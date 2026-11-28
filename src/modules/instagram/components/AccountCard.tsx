"use client";

import Link from "next/link";
import type { Route } from "next";
import { AlertTriangle, Users } from "lucide-react";

import { Card } from "@/shared/ui/Card";
import { RelativeTime } from "@/shared/ui/RelativeTime";
import type { Account } from "../schemas";
import { AccountStatusBadge } from "./AccountStatusBadge";
import { ProfileAvatar } from "./ProfileAvatar";

const compact = new Intl.NumberFormat(undefined, { notation: "compact" });

export function AccountCard({ account }: { account: Account }) {
  const warning =
    account.status === "needs_reconnect"
      ? "Login expired or was revoked — reconnect to resume."
      : account.status === "connected" && !account.webhook_subscribed
        ? "DMs won't arrive until the webhook subscription succeeds."
        : account.status === "connected" && account.missing_scopes.length
          ? `Missing permissions: ${account.missing_scopes.join(", ")}`
          : null;

  return (
    <Link href={`/tools/instagram/a/${account.id}/settings` as Route} className="block focus-visible:outline-none">
      <Card className="h-full space-y-4 p-5 transition-colors hover:border-primary/40 hover:bg-muted/20">
        <div className="flex items-start gap-3">
          <ProfileAvatar src={account.profile_picture_url} name={account.name || account.username} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-semibold text-foreground">@{account.username}</p>
              <AccountStatusBadge status={account.status} />
            </div>
            {account.name ? <p className="truncate text-sm text-muted-foreground">{account.name}</p> : null}
            <p className="truncate text-xs text-muted-foreground">Page: {account.page_name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {account.followers_count !== null ? (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden /> {compact.format(account.followers_count)} followers
            </span>
          ) : null}
          {account.media_count !== null ? <span>{compact.format(account.media_count)} posts</span> : null}
          {account.last_checked_at ? (
            <span>
              Checked <RelativeTime dateTime={account.last_checked_at} />
            </span>
          ) : null}
        </div>

        {warning ? (
          <p className="flex items-start gap-2 rounded-md bg-warning/10 p-2 text-xs text-foreground">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden />
            {warning}
          </p>
        ) : null}
      </Card>
    </Link>
  );
}
