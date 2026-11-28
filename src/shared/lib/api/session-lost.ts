/**
 * Session loss handling (browser only).
 *
 * The BFF answers 401 `unauthorized` only once the session cannot be recovered:
 * the refresh token was rejected (tampered, revoked, expired) or a freshly
 * issued token was still refused. A merely unreachable backend is a 503 and
 * never lands here. On such a 401 the user is logged out for good (refresh
 * token revoked, cookies cleared) and sent to /login, which bounces back to the
 * current page after signing in.
 */

/** Pages that work signed out: a 401 there is an answer, not a lost session. */
const SIGNED_OUT_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];
const PUBLIC_PAGE_PREFIXES = ["/embed", "/captcha"];
/** BFF calls whose 401 means "wrong credentials/code", not "session gone". */
const AUTH_API_PREFIXES = ["/api/auth/", "/api/public"];

let redirecting = false;

/** True once a logout-and-redirect is under way (callers can skip error toasts). */
export function isSessionRedirectPending(): boolean {
  return redirecting;
}

/** Whether a 401 from `apiPath` should end the session on the current page. */
export function shouldEndSession(apiPath: string, pagePath: string): boolean {
  if (AUTH_API_PREFIXES.some((p) => apiPath.startsWith(p))) return false;
  if (SIGNED_OUT_PAGES.includes(pagePath)) return false;
  if (PUBLIC_PAGE_PREFIXES.some((p) => pagePath === p || pagePath.startsWith(`${p}/`))) return false;
  return true;
}

export function handleUnauthorized(apiPath: string): void {
  if (typeof window === "undefined" || redirecting) return;
  const { pathname, search } = window.location;
  if (!shouldEndSession(apiPath, pathname)) return;

  redirecting = true;
  const next = `${pathname}${search}`;
  const target = next && next !== "/" ? `/login?next=${encodeURIComponent(next)}` : "/login";
  // Revoke + clear server-side, then a full navigation so the route guard sees
  // the cleared cookies and every cached query is dropped.
  void fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store" })
    .catch(() => undefined)
    .finally(() => window.location.replace(target));
}
