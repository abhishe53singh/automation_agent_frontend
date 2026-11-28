"use client";

import { ExternalLink, KeyRound, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { EMBED_PREVIEW_TOKEN_PARAM } from "@/shared/lib/embed-widget";
import {
  Button,
  ConfirmDialog,
  CopyButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/ui";

import { createEmbedPreviewToken } from "../api";
import { useRotateEmbedWidgetKey, useRotateEmbedWidgetSecret } from "../hooks";
import type { EmbedWidget } from "../schemas";
import { buildEmbedSnippets, buildServerSnippets, DEFAULT_TOKEN_PATH } from "../snippets";

const subscribeNoop = () => () => undefined;

/** `window.location.origin` on the client, "" during SSR (no hydration mismatch). */
function useAppOrigin(): string {
  return React.useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin,
    () => "",
  );
}

function minutes(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

function SnippetBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative rounded-md border border-border bg-muted">
      <pre className="overflow-x-auto whitespace-pre-wrap break-all p-3 pr-12 font-mono text-xs text-foreground">
        <code>{code}</code>
      </pre>
      <CopyButton text={code} label={label} className="absolute right-1 top-1" />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
          {n}
        </span>
        {title}
      </div>
      <div className="space-y-2 pl-7">{children}</div>
    </li>
  );
}

/** Widget secret: generate/replace, shown exactly once right after. */
function SecretControl({ widget }: { widget: EmbedWidget }) {
  const rotate = useRotateEmbedWidgetSecret();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [revealed, setRevealed] = React.useState<string | null>(null);

  const generate = () =>
    rotate.mutate(widget.id, {
      onSuccess: (data) => setRevealed(data.secret),
      onSettled: () => setConfirmOpen(false),
    });

  return (
    <div className="space-y-2">
      {revealed ? (
        <div className="space-y-1.5 rounded-md border border-warning/50 bg-warning/10 p-3">
          <p className="text-xs font-medium text-foreground">
            Copy this secret now. It won&apos;t be shown again.
          </p>
          <SnippetBlock code={revealed} label="Copy widget secret" />
          <p className="text-xs text-muted-foreground">
            Store it on your server as <code className="font-mono">WIDGET_SECRET</code> (an environment
            variable). Never put it in your website&apos;s HTML or JavaScript.
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={widget.has_secret ? "outline" : "primary"}
          disabled={rotate.isPending}
          onClick={() => (widget.has_secret ? setConfirmOpen(true) : generate())}
        >
          <KeyRound aria-hidden />
          {widget.has_secret ? "Regenerate secret" : rotate.isPending ? "Generating…" : "Generate secret"}
        </Button>
        <span className="font-mono text-xs text-muted-foreground">
          {widget.has_secret ? `Secret: ws_…${widget.secret_last4 ?? ""}` : "No secret yet"}
        </span>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Regenerate the widget secret?"
        description="The current secret stops working immediately. Your website's server can't start chats until you update WIDGET_SECRET there."
        confirmLabel="Regenerate"
        loading={rotate.isPending}
        onConfirm={generate}
      />
    </div>
  );
}

export function EmbedCodePanel({ widget }: { widget: EmbedWidget }) {
  const appOrigin = useAppOrigin();
  const rotate = useRotateEmbedWidgetKey();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [previewing, setPreviewing] = React.useState(false);
  const secure = widget.require_server_token;
  const snippets = buildEmbedSnippets({
    appOrigin,
    publicKey: widget.public_key,
    title: widget.title || widget.name,
    requireToken: secure,
  });
  const server = buildServerSnippets({ appOrigin, publicKey: widget.public_key });

  // Token widgets need a one-off start token, fetched as the owner. The tab is
  // opened synchronously (popup blockers) and pointed at the page afterwards.
  const openPreview = async () => {
    if (!secure) {
      window.open(snippets.previewUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const tab = window.open("about:blank", "_blank");
    setPreviewing(true);
    try {
      const { token } = await createEmbedPreviewToken(widget.id);
      const url = `${snippets.previewUrl}#${EMBED_PREVIEW_TOKEN_PARAM}=${encodeURIComponent(token)}`;
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch {
      tab?.close();
      toast.error("Couldn't start the preview.");
    } finally {
      setPreviewing(false);
    }
  };

  const scriptBlock = (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Paste this just before <code className="font-mono">&lt;/body&gt;</code> on every page. Visitors
        see a chat bubble in the bottom-right corner (hover shows the title); the chat window
        {secure ? ", the start token" : ""} and the conversation are only created when they click it.
        {secure ? (
          <>
            {" "}
            <code className="font-mono">data-token-url</code> is your endpoint from step 2.
          </>
        ) : null}
      </p>
      <SnippetBlock code={snippets.script} label="Copy script snippet" />
    </div>
  );

  // The inline iframe opens a chat on page load, so it's only offered without tokens.
  const embedTabs = secure ? (
    scriptBlock
  ) : (
    <Tabs defaultValue="script">
      <TabsList>
        <TabsTrigger value="script">Script (recommended)</TabsTrigger>
        <TabsTrigger value="iframe">Iframe</TabsTrigger>
      </TabsList>
      <TabsContent value="script">{scriptBlock}</TabsContent>
      <TabsContent value="iframe" className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Use this to place the chat inline inside a page instead of as a floating bubble.
        </p>
        <SnippetBlock code={snippets.iframe} label="Copy iframe snippet" />
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="space-y-4">
      {secure ? (
        <div className="space-y-4 rounded-md border border-border p-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Server token required.</span> Your
              website&apos;s server buys a single-use start token with the widget secret; a copied
              snippet is useless without one. A start token must be used within{" "}
              {minutes(widget.start_token_ttl_seconds)}, and a chat lasts{" "}
              {minutes(widget.conversation_ttl_seconds)} from the visitor&apos;s first message
              (change both in the widget settings).
            </p>
          </div>
          <ol className="space-y-4">
            <Step n={1} title="Generate the widget secret and store it on your server">
              <SecretControl widget={widget} />
            </Step>
            <Step n={2} title={`Add a token endpoint (${DEFAULT_TOKEN_PATH}) to your server`}>
              <p className="text-xs text-muted-foreground">
                It returns <code className="font-mono">{'{"token": "est_..."}'}</code>. Add your own
                checks there (rate limits, signed-in users) to control who can chat.
              </p>
              <Tabs defaultValue="node">
                <TabsList>
                  <TabsTrigger value="node">Node.js</TabsTrigger>
                  <TabsTrigger value="php">PHP</TabsTrigger>
                  <TabsTrigger value="python">Python</TabsTrigger>
                  <TabsTrigger value="curl">curl</TabsTrigger>
                </TabsList>
                <TabsContent value="node">
                  <SnippetBlock code={server.node} label="Copy Node.js example" />
                </TabsContent>
                <TabsContent value="php">
                  <SnippetBlock code={server.php} label="Copy PHP example" />
                </TabsContent>
                <TabsContent value="python">
                  <SnippetBlock code={server.python} label="Copy Python example" />
                </TabsContent>
                <TabsContent value="curl">
                  <SnippetBlock code={server.curl} label="Copy curl example" />
                </TabsContent>
              </Tabs>
            </Step>
            <Step n={3} title="Paste the widget on your pages">
              {embedTabs}
            </Step>
          </ol>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-2 rounded-md border border-warning/50 bg-warning/10 p-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <p className="text-xs text-foreground">
              Anyone who copies this snippet can run the chat on their own site and use your model
              budget{widget.allowed_origins.length ? " (browsers still block sites outside your allowed list, but scripts can call the API directly)" : ""}. Turn on{" "}
              <span className="font-medium">Require server token</span> in the widget settings to
              prevent this.
            </p>
          </div>
          {embedTabs}
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={previewing} onClick={() => void openPreview()}>
          <ExternalLink aria-hidden />
          {previewing ? "Opening…" : "Preview"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
          <RefreshCw aria-hidden />
          Rotate key
        </Button>
        <span className="font-mono text-xs text-muted-foreground">Key: {widget.public_key}</span>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Rotate the widget key?"
        description="A new public key is issued immediately. Snippets already pasted on your websites stop working until you replace them with the new code."
        confirmLabel="Rotate key"
        loading={rotate.isPending}
        onConfirm={() => rotate.mutate(widget.id, { onSettled: () => setConfirmOpen(false) })}
      />
    </div>
  );
}
