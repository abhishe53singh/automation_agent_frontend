"use client";

import * as React from "react";
import Link from "next/link";
import type { Route } from "next";
import { useParams, usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { useAccount } from "../hooks";
import { AccountStatusBadge } from "./AccountStatusBadge";
import { ProfileAvatar } from "./ProfileAvatar";

export function useAccountIdParam(): string {
  const params = useParams<{ accountId: string }>();
  return params.accountId;
}

const SUB_TABS = [
  { label: "Settings", segment: "settings" },
  { label: "AI Agent", segment: "agent" },
] as const;

/** Header + sub-tabs for one connected account (`/tools/instagram/a/[accountId]/…`). */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const accountId = useAccountIdParam();
  const pathname = usePathname();
  const { data: account, isLoading, error, refetch } = useAccount(accountId);

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <Link
        href={"/tools/instagram/accounts" as Route}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All accounts
      </Link>

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading || !account ? (
        <Skeleton className="h-16 rounded-xl" />
      ) : (
        <div className="flex items-center gap-3">
          <ProfileAvatar src={account.profile_picture_url} name={account.name || account.username} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold text-foreground">@{account.username}</h1>
              <AccountStatusBadge status={account.status} />
            </div>
            <p className="truncate text-sm text-muted-foreground">
              {account.name ? `${account.name} · ` : ""}Page: {account.page_name}
            </p>
          </div>
        </div>
      )}

      <nav aria-label="Account sections" className="flex gap-1 border-b border-border">
        {SUB_TABS.map((tab) => {
          const href = `/tools/instagram/a/${accountId}/${tab.segment}`;
          const active = pathname === href;
          return (
            <Link
              key={tab.segment}
              href={href as Route}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {error ? null : children}
    </div>
  );
}
