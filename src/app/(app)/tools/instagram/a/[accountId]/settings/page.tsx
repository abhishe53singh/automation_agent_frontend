"use client";

import * as React from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, RefreshCw, Unplug, XCircle } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { RelativeTime } from "@/shared/ui/RelativeTime";
import { Skeleton } from "@/shared/ui/Skeleton";
import { useAccount, useDisconnectAccount, useRefreshAccount } from "@/modules/instagram/hooks";
import { useAccountIdParam } from "@/modules/instagram/components/AccountShell";
import { ConnectButton } from "@/modules/instagram/components/ConnectButton";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-foreground sm:col-span-2">{children}</dd>
    </div>
  );
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {ok ? (
        <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
      ) : (
        <XCircle className="h-4 w-4 text-warning" aria-hidden />
      )}
      {children}
    </span>
  );
}

function when(iso: string | null, never: string) {
  return iso ? new Date(iso).toLocaleString() : never;
}

export default function InstagramAccountSettingsPage() {
  const accountId = useAccountIdParam();
  const router = useRouter();
  const { data: account, isLoading } = useAccount(accountId);
  const refresh = useRefreshAccount();
  const disconnect = useDisconnectAccount();
  const [confirming, setConfirming] = React.useState(false);

  if (isLoading || !account) return <Skeleton className="h-80 rounded-xl" />;

  const isDisconnected = account.status === "disconnected";

  const doDisconnect = (deleteData: boolean) =>
    disconnect.mutate(
      { id: account.id, deleteData },
      {
        onSuccess: () => {
          setConfirming(false);
          if (deleteData) router.replace("/tools/instagram/accounts" as Route);
        },
      },
    );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="p-5 lg:col-span-2">
        <h2 className="mb-2 text-base font-semibold text-foreground">Connection</h2>
        {account.status === "needs_reconnect" ? (
          <div className="mb-3 flex items-start gap-2 rounded-md bg-warning/10 p-3 text-sm text-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <span>
              The saved login stopped working{account.last_error ? `: ${account.last_error}` : ""}. Reconnect to resume
              — your data is kept.
            </span>
          </div>
        ) : account.last_error && !isDisconnected ? (
          <div className="mb-3 flex items-start gap-2 rounded-md bg-warning/10 p-3 text-sm text-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <span>{account.last_error}</span>
          </div>
        ) : null}
        <dl className="divide-y divide-border">
          <Row label="Instagram account">
            @{account.username} <span className="text-muted-foreground">(id {account.ig_user_id})</span>
          </Row>
          <Row label="Facebook Page">
            {account.page_name} <span className="text-muted-foreground">(id {account.page_id})</span>
          </Row>
          <Row label="DM webhook">
            {isDisconnected ? (
              "—"
            ) : (
              <Check ok={account.webhook_subscribed}>
                {account.webhook_subscribed ? "Page subscribed to this app" : "Not subscribed — use Check now to retry"}
              </Check>
            )}
          </Row>
          <Row label="Permissions">
            {account.missing_scopes.length ? (
              <Check ok={false}>Missing {account.missing_scopes.join(", ")} — reconnect and allow them</Check>
            ) : (
              <Check ok>All required permissions granted</Check>
            )}
          </Row>
          <Row label="Page roles">{account.page_tasks.length ? account.page_tasks.join(", ") : "—"}</Row>
          <Row label="Login expires">{when(account.token_expires_at, "Never (Page token)")}</Row>
          <Row label="Data access until">{when(account.data_access_expires_at, "—")}</Row>
          <Row label="Last checked">
            {account.last_checked_at ? <RelativeTime dateTime={account.last_checked_at} /> : "Never"}
          </Row>
          <Row label="Connected">
            <RelativeTime dateTime={account.connected_at} />
          </Row>
        </dl>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold text-foreground">Actions</h2>
          {!isDisconnected ? (
            <Button
              variant="outline"
              className="w-full gap-2"
              disabled={refresh.isPending}
              onClick={() => refresh.mutate(account.id)}
            >
              <RefreshCw className={refresh.isPending ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              {refresh.isPending ? "Checking…" : "Check now"}
            </Button>
          ) : null}
          <div className="[&>button]:w-full">
            <ConnectButton
              label={isDisconnected ? "Connect again" : "Reconnect"}
              variant={account.status === "connected" ? "outline" : "primary"}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Reconnect signs in with Facebook again and refreshes this account&apos;s login without losing data.
          </p>
        </Card>

        <Card className="space-y-3 border-destructive/30 p-5">
          <h2 className="text-base font-semibold text-foreground">{isDisconnected ? "Delete" : "Disconnect"}</h2>
          <p className="text-xs text-muted-foreground">
            {isDisconnected
              ? `@${account.username} is disconnected; its history is kept until you delete it.`
              : `Stops DMs and publishing for @${account.username}. You can keep its history or delete everything.`}
          </p>
          <Button variant="destructive" className="w-full gap-2" onClick={() => setConfirming(true)}>
            <Unplug className="h-4 w-4" />
            {isDisconnected ? "Delete account data" : "Disconnect"}
          </Button>
        </Card>
      </div>

      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title={isDisconnected ? `Delete @${account.username}?` : `Disconnect @${account.username}?`}
        description={
          isDisconnected
            ? "This permanently deletes the account and all its conversations and posts in this app."
            : "The app stops receiving this account's DMs and stops publishing. Choose what happens to its data."
        }
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={disconnect.isPending}>
              Cancel
            </Button>
            {!isDisconnected ? (
              <Button variant="secondary" onClick={() => doDisconnect(false)} disabled={disconnect.isPending}>
                Disconnect, keep history
              </Button>
            ) : null}
            <Button variant="destructive" onClick={() => doDisconnect(true)} disabled={disconnect.isPending}>
              {disconnect.isPending ? "Working…" : "Delete everything"}
            </Button>
          </div>
        }
      />
    </div>
  );
}
