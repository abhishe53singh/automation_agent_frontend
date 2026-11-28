"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { userKeys } from "@/modules/users/api";

import { isApiError } from "@/shared/lib/api";
import { useSessionExpiryRedirect } from "@/shared/lib/auth-redirect";

/** Where a signed-in non-admin lands instead of seeing an error. */
export const ADMIN_DENIED_REDIRECT = "/";

/**
 * Turn an admin API failure into navigation instead of an error message:
 * signed out / session expired -> /login (coming back here afterwards);
 * signed in but not an admin (e.g. demoted mid-session) -> home.
 * Returns true while a redirect is under way, so callers can render nothing.
 */
export function useAdminDeniedRedirect(error: unknown): boolean {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const toLogin = useSessionExpiryRedirect();
  const code = isApiError(error) ? error.code : null;

  React.useEffect(() => {
    if (code === "unauthorized") {
      toLogin(pathname);
    } else if (code === "forbidden") {
      // Admin rights are gone: refresh the cached user so the home page
      // shows the regular view instead of trying the admin one again.
      void queryClient.invalidateQueries({ queryKey: userKeys.me });
      void queryClient.invalidateQueries({ queryKey: userKeys.session });
      router.replace(ADMIN_DENIED_REDIRECT);
    }
  }, [code, pathname, queryClient, router, toLogin]);

  return code === "unauthorized" || code === "forbidden";
}
