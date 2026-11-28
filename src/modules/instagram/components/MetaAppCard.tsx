"use client";

import * as React from "react";
import { CheckCircle2, KeyRound, Trash2 } from "lucide-react";

import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { CopyButton } from "@/shared/ui/CopyButton";
import { Input } from "@/shared/ui/Input";
import { Skeleton } from "@/shared/ui/Skeleton";
import { messageFor, useDeleteMetaApp, useSaveMetaApp, useSetupStatus } from "../hooks";

/**
 * The person's own Meta app (App ID + Secret). Logins and token checks run
 * through it, so nobody depends on an admin's app. The secret is write-only:
 * the server only ever returns a fingerprint.
 */
export function MetaAppCard() {
  const { data: setup, isLoading } = useSetupStatus();
  const save = useSaveMetaApp();
  const remove = useDeleteMetaApp();
  const app = setup?.personal_app ?? null;

  const [editing, setEditing] = React.useState(false);
  const [appId, setAppId] = React.useState("");
  const [secret, setSecret] = React.useState("");
  const [configId, setConfigId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = React.useState(false);

  const openForm = () => {
    setAppId(app?.app_id ?? "");
    setSecret("");
    setConfigId(app?.login_config_id ?? "");
    setError(null);
    setEditing(true);
  };

  if (isLoading || !setup) return <Skeleton className="h-40 rounded-xl" />;

  const showForm = editing || !app;
  const sameApp = Boolean(app && appId.trim() === app.app_id);
  const canSubmit = /^\d{5,32}$/.test(appId.trim()) && (secret.trim().length > 0 || sameApp);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    save.mutate(
      {
        app_id: appId.trim(),
        app_secret: secret.trim() || undefined,
        login_config_id: configId.trim() || null,
      },
      {
        onSuccess: () => {
          setEditing(false);
          setSecret("");
        },
        onError: (err) => setError(messageFor(err, "Couldn't save the Meta app.")),
      },
    );
  };

  return (
    <Card id="meta-app" className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-primary/10 p-2 text-primary">
            <KeyRound className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Your Meta app</h2>
            <p className="text-sm text-muted-foreground">
              Your Instagram logins go through your own Meta app. Only you can see or change it.
            </p>
          </div>
        </div>
        {app ? (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 aria-hidden /> In use
          </Badge>
        ) : setup.active_source === "platform" ? (
          <Badge variant="info">Using the shared app</Badge>
        ) : (
          <Badge variant="warning">Not set up</Badge>
        )}
      </div>

      {app && !editing ? (
        <div className="space-y-3">
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">App</dt>
              <dd className="text-foreground">
                {app.app_name ?? "—"} <span className="text-muted-foreground">(ID {app.app_id})</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Meta App Secret</dt>
              <dd className="font-mono text-xs text-foreground">saved · {app.secret_fingerprint ?? "encrypted"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Login configuration</dt>
              <dd className="text-foreground">{app.login_config_id ?? "None (standard permissions)"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Connected accounts</dt>
              <dd className="text-foreground">{app.accounts_using}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={openForm}>
              Change
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-destructive"
              disabled={app.accounts_using > 0 || remove.isPending}
              title={app.accounts_using > 0 ? "Disconnect the accounts using this app first" : undefined}
              onClick={() => setConfirmRemove(true)}
            >
              <Trash2 className="h-4 w-4" /> Remove
            </Button>
          </div>
        </div>
      ) : null}

      {showForm ? (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium text-foreground">Meta App ID</span>
              <Input
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 1234567890123456"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-foreground">Meta App Secret</span>
              <Input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                autoComplete="new-password"
                placeholder={sameApp ? "Leave empty to keep the saved secret" : "From App settings → Basic"}
              />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="font-medium text-foreground">
                Login configuration ID{" "}
                <span className="font-normal text-muted-foreground">
                  (needed for Business-type apps — Facebook shows “Invalid Scopes” without it)
                </span>
              </span>
              <Input
                value={configId}
                onChange={(e) => setConfigId(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                placeholder="Facebook Login for Business → Configurations → Configuration ID"
              />
            </label>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!canSubmit || save.isPending}>
              {save.isPending ? "Checking with Meta…" : "Save app"}
            </Button>
            {app ? (
              <Button type="button" variant="outline" onClick={() => setEditing(false)} disabled={save.isPending}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}

      {setup.webhook ? (
        <div className="space-y-2 rounded-md border border-border p-3 text-sm">
          <h3 className="font-medium text-foreground">Webhook</h3>
          {setup.webhook.callback_url ? (
            <>
              <p className="text-muted-foreground">
                Meta app → Webhooks → Instagram: paste these, subscribe to <em>messages</em>.
              </p>
              <div className="space-y-1">
                <span className="text-muted-foreground">Callback URL</span>
                <span className="flex items-center gap-2">
                  <code className="break-all rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                    {setup.webhook.callback_url}
                  </code>
                  <CopyButton text={setup.webhook.callback_url} size="sm" variant="ghost" />
                </span>
              </div>
              {setup.webhook.verify_token ? (
                <div className="space-y-1">
                  <span className="text-muted-foreground">Verify token</span>
                  <span className="flex items-center gap-2">
                    <code className="break-all rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                      {setup.webhook.verify_token}
                    </code>
                    <CopyButton text={setup.webhook.verify_token} size="sm" variant="ghost" />
                  </span>
                </div>
              ) : null}
            </>
          ) : null}
          {!setup.webhook.public_base_configured ? (
            <p className="text-warning">
              Set PUBLIC_API_BASE_URL (an HTTPS tunnel to the backend) to get your webhook URL.
            </p>
          ) : null}
        </div>
      ) : null}

      <details className="rounded-md border border-border bg-muted/20 p-3 text-sm" open={!app}>
        <summary className="cursor-pointer font-medium text-foreground">How to create your Meta app</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-muted-foreground">
          <li>
            Go to{" "}
            <a
              href="https://developers.facebook.com/apps/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              developers.facebook.com
            </a>{" "}
            <span className="text-foreground">→ My Apps → Create App</span>, type{" "}
            <em>Business</em>.
          </li>
          <li>
            Under <em>Use cases</em>, add <em>Manage messaging &amp; content on Instagram</em> (Instagram API with
            Facebook Login — not “Instagram Login”), then in its <em>Customize → Permissions</em> add:{" "}
            <span className="text-foreground">{setup.required_scopes.join(", ")}</span>, plus business_management.
          </li>
          <li>
            Open <em>Facebook Login for Business → Configurations → Create configuration</em>: choose{" "}
            <em>User access token</em>, tick the same permissions, save, and paste its{" "}
            <strong className="text-foreground">Configuration ID</strong> into the field above.
          </li>
          <li>
            In Facebook Login → Settings, add this <strong className="text-foreground">Valid OAuth Redirect URI</strong>:
            <span className="mt-1 flex items-center gap-2">
              <code className="break-all rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                {setup.redirect_uri}
              </code>
              <CopyButton text={setup.redirect_uri} size="sm" variant="ghost" />
            </span>
          </li>
          <li>
            Copy the <em>Meta App ID</em> and <em>Meta App Secret</em> from App settings → Basic and save them here.
          </li>
          <li>
            While the app is unpublished, only people with a role on it (you, plus anyone you add as a tester) can
            connect through it.
          </li>
        </ol>
      </details>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove your Meta app?"
        description="You won't be able to connect Instagram accounts until you add an app again."
        confirmLabel="Remove"
        loading={remove.isPending}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setConfirmRemove(false) })}
      />
    </Card>
  );
}
