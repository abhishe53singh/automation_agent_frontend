import { cookies } from "next/headers";

import { getServerEnv } from "@/config/env";
import { HttpError, codeForUpstreamStatus, messageFromUpstream } from "./errors";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  setSessionCookies,
  upstreamBaseUrl,
  type SessionTokens,
} from "./session";

/**
 * Upstream proxy with refresh-on-401 (.agent/phase_2.txt items 10-11).
 *
 * Only this module knows the FastAPI host. It attaches
 * `Authorization: Bearer <at>` to every call, and when the backend answers 401
 * it rotates the refresh token via `POST /auth/refresh`, re-sends the request
 * exactly ONCE, and otherwise gives up and clears the cookies. A backend that
 * is merely unreachable never clears them.
 */

export interface UpstreamRequest {
  path: string;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** Serialized as JSON unless it is FormData/ArrayBuffer (uploads pass through). */
  body?: unknown;
  /** Send a form-urlencoded body — the backend's /auth/login expects that. */
  form?: Record<string, string>;
  headers?: Record<string, string>;
  /** An array value repeats the key (`?ids=a&ids=b`), e.g. FastAPI list params. */
  query?: Record<string, string | number | boolean | readonly string[] | null | undefined>;
  /** Skip the Authorization header (public upstream routes). */
  anonymous?: boolean;
  timeoutMs?: number;
  redirect?: RequestRedirect;
}

export interface UpstreamResult<T = unknown> {
  data: T;
  status: number;
  headers: Headers;
}

interface TokenPair {
  access_token: string;
  refresh_token: string;
}

const DEFAULT_UPSTREAM_TIMEOUT_MS = 20_000;
const REFRESH_TIMEOUT_MS = 10_000;

function buildQuery(query: UpstreamRequest["query"]): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
      continue;
    }
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function isTokenPair(value: unknown): value is TokenPair {
  return (
    !!value &&
    typeof value === "object" &&
    typeof (value as TokenPair).access_token === "string" &&
    typeof (value as TokenPair).refresh_token === "string"
  );
}

/**
 * Refresh outcome. Only `rejected` (the backend refused the refresh token, or
 * there is none) ends the session; `unavailable` (backend down, timeout) keeps
 * the cookies so a server restart never logs anyone out.
 */
export type RefreshResult =
  | { outcome: "ok"; tokens: SessionTokens }
  | { outcome: "rejected" }
  | { outcome: "unavailable" };

/**
 * Single-flight refresh, keyed by the refresh token (.agent/API_CONTEXT.txt §2).
 * The backend REVOKES the presented token on rotation, so concurrent requests
 * carrying the same token must share one rotation. A successful result is also
 * kept for a short grace period: a request the browser sent before it received
 * the new cookies still carries the old token and must get the same new pair
 * instead of a rejection.
 *
 * Exported so the stream/binary proxies reuse the SAME map; a second
 * implementation would reintroduce the very race this prevents.
 */
const REFRESH_GRACE_MS = 30_000;
const refreshes = new Map<string, { result: Promise<RefreshResult>; expires: number }>();

export async function refreshTokens(): Promise<RefreshResult> {
  const refreshToken = await readCookie(REFRESH_COOKIE);
  if (!refreshToken) return { outcome: "rejected" };

  const now = Date.now();
  for (const [key, entry] of refreshes) if (entry.expires <= now) refreshes.delete(key);

  const cached = refreshes.get(refreshToken);
  if (cached) return cached.result;

  const result = performRefresh(refreshToken);
  const entry = { result, expires: Number.POSITIVE_INFINITY };
  refreshes.set(refreshToken, entry);
  void result.then((r) => {
    // Only successful rotations are replayed; anything else is retried next time.
    if (r.outcome === "ok") entry.expires = Date.now() + REFRESH_GRACE_MS;
    else refreshes.delete(refreshToken);
  });
  return result;
}

async function performRefresh(refreshToken: string): Promise<RefreshResult> {
  try {
    const response = await fetch(`${upstreamBaseUrl()}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) {
      if (getServerEnv().API_DEBUG) console.error(`[upstream] refresh rejected (${response.status})`);
      return { outcome: "rejected" };
    }
    if (!response.ok) {
      console.error(`[upstream] refresh failed with status ${response.status}`);
      return { outcome: "unavailable" };
    }

    const payload: unknown = await response.json();
    if (!isTokenPair(payload)) {
      console.error("[upstream] refresh returned a malformed Token payload");
      return { outcome: "unavailable" };
    }
    return {
      outcome: "ok",
      tokens: { accessToken: payload.access_token, refreshToken: payload.refresh_token },
    };
  } catch (error) {
    console.error("[upstream] refresh request failed:", error);
    return { outcome: "unavailable" };
  }
}

export const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please sign in again.";

/** The session is over: drop the cookies and answer 401 (the client then logs out). */
export async function endSession(): Promise<never> {
  await clearSessionCookies();
  throw new HttpError("unauthorized", 401, SESSION_EXPIRED_MESSAGE);
}

/**
 * Rotate the session and return the new access token, writing the new cookies
 * on THIS request's response (every waiter does, not only the one that ran the
 * rotation). Rejected: cookies cleared + 401. Backend unreachable: 503 and the
 * cookies are kept.
 */
export async function refreshSession(): Promise<string> {
  const result = await refreshTokens();
  if (result.outcome === "ok") {
    await setSessionCookies(result.tokens);
    return result.tokens.accessToken;
  }
  if (result.outcome === "rejected") return endSession();
  throw new HttpError(
    "upstream",
    503,
    "Couldn't reach the server to renew your session. Try again in a moment.",
  );
}

function requestInit(request: UpstreamRequest, accessToken: string | null): RequestInit {
  const headers: Record<string, string> = { Accept: "application/json", ...request.headers };

  let body: BodyInit | undefined;
  if (request.form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(request.form).toString();
  } else if (request.body instanceof FormData || request.body instanceof ArrayBuffer) {
    // Multipart / binary passthrough: never set Content-Type ourselves.
    body = request.body as BodyInit;
  } else if (request.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(request.body);
  }

  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  return {
    method: request.method ?? "GET",
    headers,
    body,
    cache: "no-store",
    redirect: request.redirect ?? "follow",
    signal: AbortSignal.timeout(request.timeoutMs ?? DEFAULT_UPSTREAM_TIMEOUT_MS),
  };
}

/**
 * Perform one authenticated upstream call, refreshing once on 401.
 *
 * Throws `HttpError` carrying the normalized envelope code so the route handler
 * can return it verbatim; a transport failure becomes `upstream`/`timeout`.
 */
export async function callUpstream<T = unknown>(
  request: UpstreamRequest,
): Promise<UpstreamResult<T>> {
  const url = `${upstreamBaseUrl()}${request.path}${buildQuery(request.query)}`;

  if (request.anonymous) {
    return assertOk<T>(request, await safeFetch(request, url, null));
  }

  // No access cookie (cleared or browser-expired): the refresh cookie renews it.
  let accessToken = (await readCookie(ACCESS_COOKIE)) ?? (await refreshSession());

  let response = await safeFetch(request, url, accessToken);
  if (response.status !== 401) return assertOk<T>(request, response);

  // 401: rotate once, then retry the upstream call ONCE.
  accessToken = await refreshSession();
  response = await safeFetch(request, url, accessToken);
  if (response.status !== 401) return assertOk<T>(request, response);

  // Still 401 with a freshly issued token: the session is unrecoverable.
  return endSession();
}

async function safeFetch(
  request: UpstreamRequest,
  url: string,
  accessToken: string | null,
): Promise<Response> {
  try {
    return await fetch(url, requestInit(request, accessToken));
  } catch (error) {
    const isTimeout =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    if (isTimeout) throw new HttpError("timeout", 504, "The upstream request timed out.");
    if (getServerEnv().API_DEBUG) console.error("[upstream] request failed:", error);
    throw new HttpError("upstream", 502, "Cannot reach the upstream service.");
  }
}

/** Parse a successful upstream response into JSON (or text for non-JSON bodies). */
async function assertOk<T>(
  request: UpstreamRequest,
  response: Response,
): Promise<UpstreamResult<T>> {
  if (!response.ok) {
    if (request.redirect === "manual" && response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      return {
        data: { authorization_url: location, location } as T,
        status: response.status,
        headers: response.headers,
      };
    }
    const body = await safeJson(response);
    if (getServerEnv().API_DEBUG) console.error("[upstream] error body:", body);
    const code = codeForUpstreamStatus(response.status);
    throw new HttpError(
      code,
      response.status,
      // Ownership/role violations are masked as 404 upstream and must read as
      // a plain "Not found." to the browser.
      code === "not_found" ? "Not found." : messageFromUpstream(body, ""),
    );
  }

  if (response.status === 204 || request.method === "DELETE") {
    return { data: undefined as T, status: response.status, headers: response.headers };
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    return { data: text as unknown as T, status: response.status, headers: response.headers };
  }

  return { data: (await response.json()) as T, status: response.status, headers: response.headers };
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Read a session cookie from the current request. Exported for
 * `upstream-stream.ts`, which must resolve the access cookie the same way.
 */
export async function readCookie(name: string): Promise<string | null> {
  return (await cookies()).get(name)?.value ?? null;
}
