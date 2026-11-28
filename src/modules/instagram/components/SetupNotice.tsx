"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import { useSetupStatus } from "../hooks";

/** Shown until the person has a Meta app to log in through. */
export function SetupNotice() {
  const { data: setup } = useSetupStatus();
  const pathname = usePathname();
  if (!setup || setup.active_source !== "none") return null;
  const onAccountsPage = pathname === "/tools/instagram/accounts";

  return (
    <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
      <div className="space-y-1">
        <p className="font-medium text-foreground">Add your Meta app to connect Instagram</p>
        <p className="text-muted-foreground">
          Each person connects through their own Meta app, so your accounts and logins stay yours.{" "}
          {onAccountsPage ? (
            "Fill in “Your Meta app” below."
          ) : (
            <Link href={"/tools/instagram/accounts" as Route} className="font-medium text-primary hover:underline">
              Add it on the Accounts page
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
