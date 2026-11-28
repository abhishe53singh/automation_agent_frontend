"use client";

import { Camera, Info } from "lucide-react";

import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { useAccounts } from "@/modules/instagram/hooks";
import { AccountCard } from "@/modules/instagram/components/AccountCard";
import { ConnectButton } from "@/modules/instagram/components/ConnectButton";
import { MetaAppCard } from "@/modules/instagram/components/MetaAppCard";
import { SetupNotice } from "@/modules/instagram/components/SetupNotice";

export default function InstagramAccountsPage() {
  const { data: accounts, isLoading, error, refetch } = useAccounts();
  const connected = (accounts ?? []).filter((a) => a.status !== "disconnected");
  const disconnected = (accounts ?? []).filter((a) => a.status === "disconnected");

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Instagram accounts</h1>
          <p className="text-sm text-muted-foreground">
            Profiles you connected through your own Meta app. Only you can see and manage them.
          </p>
        </div>
        <ConnectButton />
      </div>

      <SetupNotice />

      <MetaAppCard />

      <Card className="flex items-start gap-3 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <div className="space-y-1">
          <p>
            You need an Instagram <strong className="text-foreground">Business or Creator</strong> account that is
            linked to a <strong className="text-foreground">Facebook Page</strong> you manage.
          </p>
          <p>
            In the Instagram app, also turn on <em>Settings → Messages and story replies → Message controls → Allow
            access to messages</em> so DMs can be answered.
          </p>
        </div>
      </Card>

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : connected.length === 0 && disconnected.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-10 w-10 text-muted-foreground" />}
          title="No accounts yet"
          description="Connect your first Instagram profile to start."
          action={<ConnectButton />}
        />
      ) : (
        <div className="space-y-6">
          {connected.length ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {connected.map((a) => (
                <AccountCard key={a.id} account={a} />
              ))}
            </div>
          ) : null}
          {disconnected.length ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Disconnected (history kept — connect again to resume)
              </h2>
              <div className="grid grid-cols-1 gap-4 opacity-80 md:grid-cols-2 xl:grid-cols-3">
                {disconnected.map((a) => (
                  <AccountCard key={a.id} account={a} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
