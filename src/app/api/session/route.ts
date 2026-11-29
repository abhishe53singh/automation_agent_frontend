import { NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { decodeJwtExpiry, getAccessToken, hasSessionCookie } from "@/server/session";
import { HttpError, toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/**
 * GET /api/session (.agent/API.md #8).
 *
 * Resolves the cookie session to a user by calling upstream `GET /users/me`
 * server-side. A dead session (401) answers 200 `{ user: null }`. A backend
 * that is down, slow or erroring is NOT "signed out": it returns the normal
 * error envelope so pages show a retry instead of "No active session".
 */
export async function GET(): Promise<NextResponse> {
  // An expired access cookie alone is not "signed out": callUpstream renews
  // it with the refresh cookie, as every other BFF route does.
  if (!(await hasSessionCookie())) {
    return NextResponse.json({ user: null, expires_at: null });
  }

  try {
    const { data } = await callUpstream<unknown>({ path: "/users/me" });
    // Read after the call: a refresh may have just rotated the token.
    const accessToken = await getAccessToken();
    return NextResponse.json({
      user: data,
      expires_at: accessToken ? decodeJwtExpiry(accessToken) : null,
    });
  } catch (error) {
    if (getServerEnv().API_DEBUG) console.error("[session] resolve failed:", error);
    // callUpstream already cleared the cookies when the session was dead.
    if (error instanceof HttpError && error.code === "unauthorized") {
      return NextResponse.json({ user: null, expires_at: null });
    }
    return toErrorResponse(error);
  }
}
