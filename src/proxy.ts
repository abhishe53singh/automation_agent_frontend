import { NextResponse, type NextRequest } from "next/server";

import { framePolicyForCaptchaKey, framePolicyForKey } from "@/server/embed-frame-policy";
import { captchaPageKey, isPublicCaptchaPath } from "@/shared/lib/captcha";
import { embedPageKey, isPublicEmbedPath } from "@/shared/lib/embed-widget";

/**
 * Route guard (.agent/phase_2.txt item 13).
 *
 * Named `proxy.ts` following Next 16's rename of the `middleware` convention
 * (`npx @next/codemod@canary middleware-to-proxy`); the export is `proxy`
 * rather than `middleware`.
 *
 * The session check is deliberately cookie-only — no upstream round trip — and
 * `next/headers` (and therefore the session helpers under src/server) is not
 * used here. The one exception is the public widget page, whose framing policy
 * is resolved from the widget's public config (src/server/embed-frame-policy). `at`/`rt` are inlined here instead of imported
 * from src/server/session for that reason; keep the two in sync.
 *
 * A *stale* token is caught by the BFF itself, which refreshes once or answers
 * 401 and clears the cookies, and the client-side 401 handling then redirects to
 * /login.
 */

const ACCESS_COOKIE = "at";
const REFRESH_COOKIE = "rt";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];

/** Prefixes that must never be redirected — the BFF answers with its own envelope. */
function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  // The public chat widget (page, loader script, BFF) works with or without an
  // app session and never redirects. `/embed/{key}` additionally gets a
  // per-widget `frame-ancestors` CSP (X-Frame-Options is omitted for /embed/*
  // in next.config.ts); an unknown widget fails closed with 'none'.
  if (isPublicEmbedPath(pathname)) {
    const response = NextResponse.next();
    if (pathname.startsWith("/embed/")) {
      const key = embedPageKey(pathname);
      response.headers.set(
        "Content-Security-Policy",
        key ? await framePolicyForKey(key) : "frame-ancestors 'none'",
      );
    }
    return response;
  }

  // The embeddable captcha (loader script + iframe page; its BFF lives under
  // /api/public above). Framing is limited to the site's allowed websites;
  // the first-party key "app" may only be framed by this app itself.
  if (isPublicCaptchaPath(pathname)) {
    const response = NextResponse.next();
    if (pathname.startsWith("/captcha/")) {
      const key = captchaPageKey(pathname);
      response.headers.set(
        "Content-Security-Policy",
        !key
          ? "frame-ancestors 'none'"
          : key === "app"
            ? "frame-ancestors 'self'"
            : await framePolicyForCaptchaKey(key),
      );
    }
    return response;
  }

  // Either cookie counts: the access cookie is long-lived (no 30-min cap), and the
  // persistent refresh cookie lets the BFF mint a new one on the first API call.
  // Only a manual logout or a rejected (tampered/revoked) refresh token clears it.
  const hasSession = Boolean(
    request.cookies.get(ACCESS_COOKIE)?.value || request.cookies.get(REFRESH_COOKIE)?.value,
  );
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  // Signed-in users have no reason to see the auth pages.
  if (hasSession && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!hasSession && !isAuthRoute && !isApiPath(pathname)) {
    // Preserve the intended destination so login can bounce back to it.
    const target = new URL("/login", request.url);
    if (pathname !== "/" && !pathname.startsWith("/_")) {
      target.searchParams.set("next", `${pathname}${search}`);
    }
    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  // Everything except Next internals, the BFF itself and static assets.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
