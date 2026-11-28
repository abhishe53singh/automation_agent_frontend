"use client";

import * as React from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Clock,
  Lock,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Search,
} from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Input } from "@/shared/ui/Input";
import { RelativeTime } from "@/shared/ui/RelativeTime";
import { Skeleton } from "@/shared/ui/Skeleton";
import { Textarea } from "@/shared/ui/Textarea";
import {
  useAccounts,
  useConversation,
  useConversations,
  useMarkRead,
  useMessages,
} from "../hooks";
import type { Conversation, ConversationMode, Message } from "../schemas";
import { ContactNotes } from "./ContactNotes";
import { ProfileAvatar } from "./ProfileAvatar";

const FILTERS: { label: string; mode?: ConversationMode }[] = [
  { label: "All" },
  { label: "AI", mode: "ai" },
  { label: "Needs human", mode: "human" },
  { label: "Resolved", mode: "resolved" },
];

const MODE_BADGE: Record<ConversationMode, { label: string; variant: "info" | "warning" | "neutral" }> = {
  ai: { label: "AI", variant: "info" },
  human: { label: "Needs human", variant: "warning" },
  resolved: { label: "Resolved", variant: "neutral" },
};

const SENDER_LABEL: Record<Message["sender"], string> = {
  customer: "Customer",
  ai: "AI",
  human: "You",
  instagram_app: "Instagram app",
};

function contactName(c: Conversation["contact"]): string {
  return c.name || (c.username ? `@${c.username}` : `User ${c.igsid.slice(-6)}`);
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const LIST_COLLAPSED_KEY = "ig-inbox-list-collapsed";

const collapsedListeners = new Set<() => void>();
let collapsedMemory: boolean | null = null; // wins over storage once toggled

function readCollapsed(): boolean {
  if (collapsedMemory !== null) return collapsedMemory;
  try {
    return localStorage.getItem(LIST_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeCollapsed(cb: () => void): () => void {
  collapsedListeners.add(cb);
  return () => collapsedListeners.delete(cb);
}

/** Chat-list collapsed state, remembered per browser; always expanded on the server. */
function useListCollapsed(): [boolean, (v: boolean) => void] {
  const collapsed = React.useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const update = React.useCallback((v: boolean) => {
    collapsedMemory = v;
    try {
      localStorage.setItem(LIST_COLLAPSED_KEY, v ? "1" : "0");
    } catch {
      /* storage unavailable: still works until reload */
    }
    collapsedListeners.forEach((cb) => cb());
  }, []);
  return [collapsed, update];
}

export function InboxView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selectedId = params.get("c");

  const accounts = useAccounts();
  const [mode, setMode] = React.useState<ConversationMode | undefined>(undefined);
  const [accountId, setAccountId] = React.useState("");
  const [search, setSearch] = React.useState("");
  const q = useDebounced(search.trim(), 300);
  const [collapsed, setCollapsed] = useListCollapsed();

  const connected = (accounts.data ?? []).filter((a) => a.status !== "disconnected");
  const hasAccounts = (accounts.data ?? []).length > 0;
  const list = useConversations({ mode, account_id: accountId || undefined, q: q || undefined }, hasAccounts);
  const conversations = list.data?.pages.flatMap((p) => p.items) ?? [];

  const select = (id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("c", id);
    else next.delete("c");
    const qs = next.toString();
    router.replace((qs ? `${pathname}?${qs}` : pathname) as Route, { scroll: false });
  };

  if (accounts.isLoading) return <Skeleton className="m-4 h-96 rounded-xl sm:m-6" />;
  if (accounts.error) {
    return (
      <div className="p-4 sm:p-6">
        <ErrorNotice error={accounts.error} onRetry={() => void accounts.refetch()} />
      </div>
    );
  }
  if (!hasAccounts) {
    return (
      <div className="p-4 sm:p-6">
        <EmptyState
          icon={<Camera className="h-10 w-10 text-muted-foreground" />}
          title="No Instagram accounts connected"
          description="Connect an Instagram Business or Creator account to see its DMs here."
          action={
            <Button asChild>
              <Link href={"/tools/instagram/accounts" as Route}>Go to Accounts</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[480px] overflow-hidden border-t border-border">
      {/* Collapsed chat list (md and up): avatars only */}
      {collapsed ? (
        <nav
          aria-label="Chats"
          className="hidden w-16 shrink-0 flex-col items-center border-r border-border md:flex"
        >
          <div className="flex w-full justify-center border-b border-border py-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCollapsed(false)}
              aria-label="Expand chat list"
              title="Expand chat list"
            >
              <PanelLeftOpen />
            </Button>
          </div>
          <ul className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto py-2">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => select(c.id)}
                  title={contactName(c.contact)}
                  aria-label={contactName(c.contact)}
                  aria-current={c.id === selectedId ? "true" : undefined}
                  className={cn(
                    "relative rounded-full p-0.5 hover:bg-muted",
                    c.id === selectedId && "ring-2 ring-primary",
                  )}
                >
                  <ProfileAvatar src={c.contact.profile_pic_url} name={contactName(c.contact)} />
                  {c.unread_count > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-primary-foreground">
                      {c.unread_count}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {/* Chat list */}
      <aside
        className={cn(
          "flex w-full flex-col border-r border-border md:w-80 md:shrink-0",
          selectedId ? "hidden md:flex" : "flex",
          collapsed && "md:hidden",
        )}
      >
        <div className="space-y-2 border-b border-border p-3">
          <div className="flex flex-wrap items-center gap-1">
            {FILTERS.map((f) => (
              <Button
                key={f.label}
                size="sm"
                variant={mode === f.mode ? "secondary" : "ghost"}
                onClick={() => setMode(f.mode)}
              >
                {f.label}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto hidden h-8 w-8 md:inline-flex"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse chat list"
              title="Collapse chat list"
            >
              <PanelLeftClose />
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats"
              className="pl-8"
              aria-label="Search chats"
            />
          </div>
          {connected.length > 1 ? (
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              aria-label="Account"
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
            >
              <option value="">All accounts</option>
              {connected.map((a) => (
                <option key={a.id} value={a.id}>
                  @{a.username}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto">
          {list.error ? (
            <div className="p-3">
              <ErrorNotice error={list.error} onRetry={() => void list.refetch()} />
            </div>
          ) : list.isLoading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 rounded-md" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <EmptyState
              className="p-6"
              icon={<MessageSquare className="h-8 w-8 text-muted-foreground" />}
              title={mode || q || accountId ? "No matching chats" : "No conversations yet"}
              description={
                mode || q || accountId
                  ? "Try a different filter or search."
                  : "DMs to your connected accounts appear here once the webhook is set up."
              }
            />
          ) : (
            <ul>
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => select(c.id)}
                    className={cn(
                      "flex w-full items-start gap-3 border-b border-border px-3 py-2.5 text-left hover:bg-muted/50",
                      c.id === selectedId && "bg-muted",
                    )}
                  >
                    <ProfileAvatar src={c.contact.profile_pic_url} name={contactName(c.contact)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-sm text-foreground",
                            c.unread_count > 0 ? "font-semibold" : "font-medium",
                          )}
                        >
                          {contactName(c.contact)}
                        </span>
                        {c.last_message_at ? (
                          <RelativeTime
                            dateTime={c.last_message_at}
                            className="shrink-0 text-xs text-muted-foreground"
                          />
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted-foreground">
                          {c.last_message_preview ?? "—"}
                        </span>
                        {c.unread_count > 0 ? (
                          <span className="shrink-0 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                            {c.unread_count}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                        {c.mode !== "ai" ? <span>{MODE_BADGE[c.mode].label} ·</span> : null}
                        {connected.length > 1 ? <span>@{c.account_username}</span> : null}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
              {list.hasNextPage ? (
                <li className="p-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={list.isFetchingNextPage}
                    onClick={() => void list.fetchNextPage()}
                  >
                    {list.isFetchingNextPage ? "Loading…" : "Load more"}
                  </Button>
                </li>
              ) : null}
            </ul>
          )}
        </div>
      </aside>

      {selectedId ? (
        <Thread key={selectedId} id={selectedId} onBack={() => select(null)} />
      ) : (
        <div className="hidden flex-1 items-center justify-center md:flex">
          <EmptyState
            icon={<MessageSquare className="h-8 w-8 text-muted-foreground" />}
            title="Select a chat"
            description="Pick a conversation on the left to read it."
          />
        </div>
      )}
    </div>
  );
}

/** Current time, refreshed every minute (keeps render pure). */
function useNow(): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function WindowPill({ conv }: { conv: Conversation }) {
  const now = useNow();
  if (!conv.window_open || !conv.window_closes_at) {
    return (
      <Badge variant="neutral" className="gap-1">
        <Lock aria-hidden /> Reply window closed
      </Badge>
    );
  }
  const ms = new Date(conv.window_closes_at).getTime() - now;
  const hours = Math.floor(ms / 3_600_000);
  const label = hours >= 1 ? `${hours} h` : `${Math.max(1, Math.ceil(ms / 60_000))} min`;
  return (
    <Badge variant={hours < 2 ? "warning" : "success"} className="gap-1">
      <Clock aria-hidden /> Reply window closes in {label}
    </Badge>
  );
}

function Thread({ id, onBack }: { id: string; onBack: () => void }) {
  const conv = useConversation(id);
  const messages = useMessages(id);
  const markRead = useMarkRead();
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const markedRef = React.useRef(false);

  const unread = conv.data?.unread_count ?? 0;
  const { mutate: mark } = markRead;
  React.useEffect(() => {
    if (unread > 0 && !markedRef.current) {
      markedRef.current = true;
      mark(id);
    }
  }, [unread, id, mark]);

  const items = React.useMemo(
    () => (messages.data ? [...messages.data.pages].reverse().flatMap((p) => p.items) : []),
    [messages.data],
  );
  const lastId = items.at(-1)?.id;
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  if (conv.error) {
    return (
      <div className="flex-1 p-4">
        <ErrorNotice error={conv.error} onRetry={() => void conv.refetch()} />
      </div>
    );
  }
  if (!conv.data) return <Skeleton className="m-4 flex-1 rounded-xl" />;
  const c = conv.data;

  return (
    <>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b border-border p-3">
          <Button variant="ghost" size="sm" className="md:hidden" onClick={onBack} aria-label="Back to chats">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <ProfileAvatar src={c.contact.profile_pic_url} name={contactName(c.contact)} />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{contactName(c.contact)}</div>
            <div className="truncate text-xs text-muted-foreground">to @{c.account_username}</div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Badge variant={MODE_BADGE[c.mode].variant}>{MODE_BADGE[c.mode].label}</Badge>
            <WindowPill conv={c} />
          </div>
        </header>
        {c.mode === "human" && c.handoff_reason ? (
          <div className="border-b border-border bg-warning/10 px-3 py-2 text-xs text-foreground">
            Handed to a human: {c.handoff_reason}
          </div>
        ) : null}

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {messages.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                disabled={messages.isFetchingNextPage}
                onClick={() => void messages.fetchNextPage()}
              >
                {messages.isFetchingNextPage ? "Loading…" : "Load older"}
              </Button>
            </div>
          ) : null}
          {messages.error ? (
            <ErrorNotice error={messages.error} onRetry={() => void messages.refetch()} />
          ) : messages.isLoading ? (
            <Skeleton className="h-32 rounded-md" />
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">No messages yet.</p>
          ) : (
            items.map((m) => <Bubble key={m.id} m={m} />)
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-border p-3">
          <Textarea disabled rows={2} placeholder="Replying from the inbox arrives in Phase 4." aria-label="Reply" />
        </div>
      </section>
      <ContactPanel conv={c} />
    </>
  );
}

function Bubble({ m }: { m: Message }) {
  const mine = m.sender !== "customer";
  return (
    <div className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
      {mine ? <span className="mb-0.5 text-[11px] text-muted-foreground">{SENDER_LABEL[m.sender]}</span> : null}
      <div
        className={cn(
          "max-w-[75%] space-y-1 rounded-2xl px-3 py-2 text-sm",
          mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
          m.sender === "ai" && "bg-info text-info-foreground",
        )}
      >
        {m.text ? <p className="whitespace-pre-wrap break-words">{m.text}</p> : null}
        {m.attachments.map((a, i) =>
          a.url && a.type === "image" ? (
            <a key={i} href={a.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- Instagram CDN URL */}
              <img src={a.url} alt="Attachment" referrerPolicy="no-referrer" className="max-h-60 rounded-md" />
            </a>
          ) : a.url ? (
            <a
              key={i}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 underline underline-offset-2"
            >
              <Paperclip className="h-3.5 w-3.5" /> {a.type}
            </a>
          ) : (
            <span key={i} className="flex items-center gap-1 opacity-80">
              <Paperclip className="h-3.5 w-3.5" /> {a.type}
            </span>
          ),
        )}
        {!m.text && m.attachments.length === 0 ? <p className="italic opacity-80">(unsupported message)</p> : null}
      </div>
      <span className="mt-0.5 text-[11px] text-muted-foreground">
        <RelativeTime dateTime={m.created_at} />
        {m.error ? <span className="text-destructive"> · {m.error}</span> : null}
      </span>
    </div>
  );
}

function ContactPanel({ conv }: { conv: Conversation }) {
  return (
    <aside className="hidden w-80 shrink-0 flex-col gap-4 border-l border-border p-4 xl:flex">
      <div className="flex shrink-0 flex-col items-center gap-2 text-center">
        <ProfileAvatar src={conv.contact.profile_pic_url} name={contactName(conv.contact)} size="lg" />
        <div>
          <div className="text-sm font-semibold text-foreground">{conv.contact.name ?? "Unknown name"}</div>
          {conv.contact.username ? (
            <a
              href={`https://instagram.com/${conv.contact.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline"
            >
              @{conv.contact.username}
            </a>
          ) : null}
        </div>
      </div>
      <dl className="shrink-0 space-y-1 text-sm">
        <dt className="text-muted-foreground">Account</dt>
        <dd className="text-foreground">@{conv.account_username}</dd>
      </dl>
      <ContactNotes key={conv.contact.id} contactId={conv.contact.id} />
    </aside>
  );
}
