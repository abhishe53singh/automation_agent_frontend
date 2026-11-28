import { z } from "zod";

import { apiJson, apiVoid, parseWith, TIMEOUTS } from "@/shared/lib/api";
import {
  accountSchema,
  authorizeSchema,
  contactNoteSchema,
  conversationPageSchema,
  conversationSchema,
  messagePageSchema,
  noteCategorySchema,
  pendingConnectSchema,
  setupStatusSchema,
  type Account,
  type ContactNote,
  type ContactNoteInput,
  type Conversation,
  type ConversationFilters,
  type ConversationPage,
  type MessagePage,
  type MetaAppInput,
  type NoteCategory,
  type OAuthCallbackInput,
  type PendingConnect,
  type SetupStatus,
} from "./schemas";

const BASE = "/api/instagram";
const enc = encodeURIComponent;

/** Meta calls (code exchange, Page list, subscribe) can be slow. */
const META_TIMEOUT = 45_000;

export const igKeys = {
  all: ["instagram"] as const,
  status: () => ["instagram", "status"] as const,
  accounts: () => ["instagram", "accounts"] as const,
  account: (id: string) => ["instagram", "accounts", id] as const,
  pending: (id: string) => ["instagram", "pending", id] as const,
  conversationsAll: () => ["instagram", "conversations"] as const,
  conversations: (f: ConversationFilters) => ["instagram", "conversations", "list", f] as const,
  conversation: (id: string) => ["instagram", "conversations", "detail", id] as const,
  messages: (id: string) => ["instagram", "messages", id] as const,
  notes: (contactId: string) => ["instagram", "notes", contactId] as const,
  noteCategories: () => ["instagram", "note-categories"] as const,
};

export function getSetupStatus(signal?: AbortSignal): Promise<SetupStatus> {
  return apiJson(`${BASE}/status`, { signal }, (d) => parseWith(setupStatusSchema, d, "GET /instagram/status"));
}

export function saveMetaApp(input: MetaAppInput): Promise<SetupStatus> {
  return apiJson(`${BASE}/meta-app`, { method: "PUT", body: input, timeoutMs: META_TIMEOUT }, (d) =>
    parseWith(setupStatusSchema, d, "PUT /instagram/meta-app"),
  );
}

export function deleteMetaApp(): Promise<SetupStatus> {
  return apiJson(`${BASE}/meta-app`, { method: "DELETE" }, (d) =>
    parseWith(setupStatusSchema, d, "DELETE /instagram/meta-app"),
  );
}

export function getAuthorizeUrl(): Promise<string> {
  return apiJson(`${BASE}/oauth/authorize`, { timeoutMs: TIMEOUTS.mutation }, (d) =>
    parseWith(authorizeSchema, d, "GET /instagram/oauth/authorize").authorization_url,
  );
}

export function submitOAuthCallback(input: OAuthCallbackInput): Promise<PendingConnect> {
  return apiJson(`${BASE}/oauth/callback`, { method: "POST", body: input, timeoutMs: META_TIMEOUT }, (d) =>
    parseWith(pendingConnectSchema, d, "POST /instagram/oauth/callback"),
  );
}

export function getPendingConnect(id: string, signal?: AbortSignal): Promise<PendingConnect> {
  return apiJson(`${BASE}/connect/${enc(id)}`, { signal }, (d) =>
    parseWith(pendingConnectSchema, d, "GET /instagram/connect/:id"),
  );
}

export function cancelPendingConnect(id: string): Promise<void> {
  return apiVoid(`${BASE}/connect/${enc(id)}`, { method: "DELETE" });
}

export function connectAccounts(pendingId: string, pageIds: string[]): Promise<Account[]> {
  return apiJson(
    `${BASE}/accounts`,
    { method: "POST", body: { pending_id: pendingId, page_ids: pageIds }, timeoutMs: META_TIMEOUT },
    (d) => parseWith(z.array(accountSchema), d, "POST /instagram/accounts"),
  );
}

export function listAccounts(signal?: AbortSignal): Promise<Account[]> {
  return apiJson(`${BASE}/accounts`, { signal }, (d) => parseWith(z.array(accountSchema), d, "GET /instagram/accounts"));
}

export function getAccount(id: string, signal?: AbortSignal): Promise<Account> {
  return apiJson(`${BASE}/accounts/${enc(id)}`, { signal }, (d) =>
    parseWith(accountSchema, d, "GET /instagram/accounts/:id"),
  );
}

export function refreshAccount(id: string): Promise<Account> {
  return apiJson(`${BASE}/accounts/${enc(id)}/refresh`, { method: "POST", timeoutMs: META_TIMEOUT }, (d) =>
    parseWith(accountSchema, d, "POST /instagram/accounts/:id/refresh"),
  );
}

export function disconnectAccount(id: string, deleteData: boolean): Promise<void> {
  return apiVoid(`${BASE}/accounts/${enc(id)}`, {
    method: "DELETE",
    query: { delete_data: deleteData },
    timeoutMs: META_TIMEOUT,
  });
}

export function listConversations(
  filters: ConversationFilters & { cursor?: string | null; limit?: number },
  signal?: AbortSignal,
): Promise<ConversationPage> {
  return apiJson(
    `${BASE}/conversations`,
    {
      signal,
      query: {
        account_id: filters.account_id || undefined,
        mode: filters.mode || undefined,
        q: filters.q || undefined,
        cursor: filters.cursor || undefined,
        limit: filters.limit,
      },
    },
    (d) => parseWith(conversationPageSchema, d, "GET /instagram/conversations"),
  );
}

export function getConversation(id: string, signal?: AbortSignal): Promise<Conversation> {
  return apiJson(`${BASE}/conversations/${enc(id)}`, { signal }, (d) =>
    parseWith(conversationSchema, d, "GET /instagram/conversations/:id"),
  );
}

export function listMessages(
  id: string,
  opts: { before?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<MessagePage> {
  return apiJson(
    `${BASE}/conversations/${enc(id)}/messages`,
    { signal, query: { before: opts.before, limit: opts.limit ?? 50 } },
    (d) => parseWith(messagePageSchema, d, "GET /instagram/conversations/:id/messages"),
  );
}

export function markConversationRead(id: string): Promise<Conversation> {
  return apiJson(`${BASE}/conversations/${enc(id)}/read`, { method: "POST" }, (d) =>
    parseWith(conversationSchema, d, "POST /instagram/conversations/:id/read"),
  );
}

/* ---- Contact notes ---- */

export function listContactNotes(contactId: string, signal?: AbortSignal): Promise<ContactNote[]> {
  return apiJson(`${BASE}/contacts/${enc(contactId)}/notes`, { signal }, (d) =>
    parseWith(z.array(contactNoteSchema), d, "GET /instagram/contacts/:id/notes"),
  );
}

export function createContactNote(contactId: string, input: ContactNoteInput): Promise<ContactNote> {
  return apiJson(`${BASE}/contacts/${enc(contactId)}/notes`, { method: "POST", body: input }, (d) =>
    parseWith(contactNoteSchema, d, "POST /instagram/contacts/:id/notes"),
  );
}

export function updateContactNote(noteId: string, input: Partial<ContactNoteInput>): Promise<ContactNote> {
  return apiJson(`${BASE}/notes/${enc(noteId)}`, { method: "PATCH", body: input }, (d) =>
    parseWith(contactNoteSchema, d, "PATCH /instagram/notes/:id"),
  );
}

export function deleteContactNote(noteId: string): Promise<void> {
  return apiVoid(`${BASE}/notes/${enc(noteId)}`, { method: "DELETE" });
}

export function listNoteCategories(signal?: AbortSignal): Promise<NoteCategory[]> {
  return apiJson(`${BASE}/note-categories`, { signal }, (d) =>
    parseWith(z.array(noteCategorySchema), d, "GET /instagram/note-categories"),
  );
}

export function createNoteCategory(name: string): Promise<NoteCategory> {
  return apiJson(`${BASE}/note-categories`, { method: "POST", body: { name } }, (d) =>
    parseWith(noteCategorySchema, d, "POST /instagram/note-categories"),
  );
}
