"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Spinner } from "@/shared/ui/Spinner";
import { cancelPendingConnect, submitOAuthCallback } from "@/modules/instagram/api";
import { messageFor, useConnectAccounts } from "@/modules/instagram/hooks";
import type { PendingConnect } from "@/modules/instagram/schemas";
import { ConnectButton } from "@/modules/instagram/components/ConnectButton";
import { PagePicker } from "@/modules/instagram/components/PagePicker";

type Phase =
  | { kind: "exchanging" }
  | { kind: "picking"; pending: PendingConnect }
  | { kind: "error"; message: string };

/**
 * Meta sends the browser here after Facebook Login (`?code&state` or
 * `?error…`). The code is handed to the backend once — a ref guards against
 * React's double effects, and the backend also dedupes by state — then the
 * person picks which Pages' Instagram accounts to connect.
 */
function CallbackInner() {
  const params = useSearchParams();
  const router = useRouter();
  const connect = useConnectAccounts();
  // A missing `state` is known on first render, so it seeds the error phase
  // directly instead of being set from the effect.
  const [phase, setPhase] = React.useState<Phase>(() =>
    params.get("state")
      ? { kind: "exchanging" }
      : { kind: "error", message: "This page was opened without a login result. Start the connection again." },
  );
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const started = React.useRef(false);

  React.useEffect(() => {
    const state = params.get("state");
    if (!state || started.current) return;
    started.current = true;

    submitOAuthCallback({
      state,
      code: params.get("code"),
      error: params.get("error"),
      error_description: params.get("error_description") || params.get("error_reason"),
    })
      .then((pending) => setPhase({ kind: "picking", pending }))
      .catch((error) => setPhase({ kind: "error", message: messageFor(error, "Instagram connection failed.") }));
  }, [params]);

  const cancel = (pendingId: string) => {
    void cancelPendingConnect(pendingId).catch(() => undefined);
    router.replace("/tools/instagram/accounts" as Route);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Connect Instagram</h1>
        <p className="text-sm text-muted-foreground">Choose the Instagram accounts to manage from this app.</p>
      </div>

      {phase.kind === "exchanging" ? (
        <Card className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
          <Spinner /> Checking your Facebook login and loading your Pages…
        </Card>
      ) : phase.kind === "error" ? (
        <Card className="space-y-4 p-6">
          <p className="flex items-start gap-2 text-sm text-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            {phase.message}
          </p>
          <div className="flex flex-wrap gap-2">
            <ConnectButton label="Try again" />
            <Button variant="outline" asChild>
              <Link href={"/tools/instagram/accounts" as Route}>Back to accounts</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-4 sm:p-6">
          <PagePicker
            pending={phase.pending}
            saving={connect.isPending}
            error={saveError}
            onCancel={() => cancel(phase.pending.pending_id)}
            onConnect={(pageIds) => {
              setSaveError(null);
              connect.mutate(
                { pendingId: phase.pending.pending_id, pageIds },
                {
                  onSuccess: (saved) =>
                    router.replace(
                      (saved.length === 1
                        ? `/tools/instagram/a/${saved[0].id}/settings`
                        : "/tools/instagram/accounts") as Route,
                    ),
                  onError: (error) => setSaveError(messageFor(error, "Couldn't save the selected accounts.")),
                },
              );
            }}
          />
        </Card>
      )}
    </div>
  );
}

export default function InstagramConnectCallbackPage() {
  // useSearchParams needs a Suspense boundary under static rendering.
  return (
    <Suspense fallback={null}>
      <CallbackInner />
    </Suspense>
  );
}
