import { NextResponse } from "next/server";

import { HttpError, toErrorResponse } from "@/server/errors";

/**
 * Error response for the /api/admin/* BFF routes.
 *
 * App code (fetch) still gets the normal JSON envelope (401 / 403) and
 * redirects on its own. A person who opens an admin API URL directly in the
 * browser is redirected instead of shown an error: signed out -> /login,
 * signed in but not an admin -> the home page.
 */
export function adminErrorResponse(request: Request, error: unknown): NextResponse {
  const isNavigation =
    request.headers.get("sec-fetch-mode") === "navigate" ||
    (request.headers.get("accept") ?? "").includes("text/html");

  if (isNavigation && error instanceof HttpError) {
    if (error.status === 401) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", "/admin");
      return NextResponse.redirect(login, 303);
    }
    if (error.status === 403) {
      return NextResponse.redirect(new URL("/", request.url), 303);
    }
  }
  return toErrorResponse(error);
}
