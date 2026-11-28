"use client";

import Link from "next/link";
import type { Route } from "next";
import { CalendarClock, Camera, Inbox, KeyRound } from "lucide-react";

import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { useAccounts } from "@/modules/instagram/hooks";
import { AccountCard } from "@/modules/instagram/components/AccountCard";
import { ConnectButton } from "@/modules/instagram/components/ConnectButton";
import { SetupNotice } from "@/modules/instagram/components/SetupNotice";

function Stat({ label, value, href, icon: Icon }: { label: string; value: string; href: string; icon: typeof Inbox }) {
  return (
    <Link href={href as Route} className="block focus-visible:outline-none">
      <Card className="flex items-center gap-3 p-4 transition-colors hover:border-primary/40">
        <div className="rounded-md bg-primary/10 p-2 text-primary">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <p className="text-xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </Card>
    </Link>
  );
}

export default function InstagramOverviewPage() {
  const { data: accounts, isLoading, error, refetch } = useAccounts();
  const active = (accounts ?? []).filter((a) => a.status !== "disconnected");
  const attention = active.filter((a) => a.status === "needs_reconnect" || !a.webhook_subscribed).length;

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Your connected Instagram profiles. DM auto-replies and scheduled posts arrive in later phases.
          </p>
        </div>
        <ConnectButton />
      </div>

      <SetupNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Connected accounts" value={isLoading ? "–" : String(active.length)} href="/tools/instagram/accounts" icon={KeyRound} />
        <Stat label="Need attention" value={isLoading ? "–" : String(attention)} href="/tools/instagram/accounts" icon={Camera} />
        <Stat label="DM inbox (Phase 3)" value="—" href="/tools/instagram/inbox" icon={Inbox} />
      </div>

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : active.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-10 w-10 text-muted-foreground" />}
          title="No Instagram account connected"
          description="Connect an Instagram Business or Creator account through the Facebook Page it's linked to."
          action={<ConnectButton />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {active.map((a) => (
            <AccountCard key={a.id} account={a} />
          ))}
        </div>
      )}

      <Card className="flex items-start gap-3 p-4 text-sm text-muted-foreground">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Post scheduling (composer, AI captions, calendar) comes in Phases 6–7.
      </Card>
    </div>
  );
}
