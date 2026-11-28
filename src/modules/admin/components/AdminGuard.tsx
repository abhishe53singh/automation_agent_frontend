"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { ADMIN_DENIED_REDIRECT, useAdminDeniedRedirect } from "../guard";
import { useMe } from "@/modules/users/hooks";
import { Skeleton } from "@/shared/ui";

/**
 * Admin-only pages. Never shows an error to the wrong person:
 * - not signed in: the route proxy already sends them to /login; an expired
 *   session found here does the same (and returns here after sign-in);
 * - signed in as a regular USER: sent to the home page.
 * The backend enforces the same rule on every /admin endpoint (403).
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const redirecting = useAdminDeniedRedirect(me.error);
  const notAdmin = me.data !== undefined && !me.data.is_admin;

  React.useEffect(() => {
    if (notAdmin) router.replace(ADMIN_DENIED_REDIRECT);
  }, [notAdmin, router, pathname]);

  if (me.data?.is_admin) return <>{children}</>;

  if (me.error && !redirecting) {
    return (
      <p className="text-sm text-muted-foreground">
        Could not check your access.{" "}
        <button type="button" className="text-primary hover:underline" onClick={() => void me.refetch()}>
          Try again
        </button>
      </p>
    );
  }

  // Loading, or on the way out: render nothing admin-specific.
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
