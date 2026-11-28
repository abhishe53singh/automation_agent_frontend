"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { isApiError } from "@/shared/lib/api";
import {
  connectAccounts,
  createContactNote,
  createNoteCategory,
  deleteContactNote,
  deleteMetaApp,
  disconnectAccount,
  getAccount,
  getAuthorizeUrl,
  getConversation,
  getSetupStatus,
  igKeys,
  listAccounts,
  listContactNotes,
  listConversations,
  listMessages,
  listNoteCategories,
  markConversationRead,
  updateContactNote,
  refreshAccount,
  saveMetaApp,
} from "./api";
import type {
  Account,
  ContactNote,
  ContactNoteInput,
  Conversation,
  ConversationFilters,
  MetaAppInput,
  NoteCategory,
} from "./schemas";

export function messageFor(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback;
}

export function useSetupStatus() {
  return useQuery({
    queryKey: igKeys.status(),
    queryFn: ({ signal }) => getSetupStatus(signal),
    staleTime: 5 * 60_000,
  });
}

export function useAccounts() {
  return useQuery({
    queryKey: igKeys.accounts(),
    queryFn: ({ signal }) => listAccounts(signal),
    staleTime: 30_000,
  });
}

export function useAccount(id: string | undefined) {
  return useQuery({
    queryKey: igKeys.account(id ?? ""),
    queryFn: ({ signal }) => getAccount(id as string, signal),
    enabled: Boolean(id),
  });
}

export function useSaveMetaApp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MetaAppInput) => saveMetaApp(input),
    onSuccess: (status) => {
      qc.setQueryData(igKeys.status(), status);
      toast.success(`Saved ${status.personal_app?.app_name ?? "your Meta app"}`);
    },
  });
}

export function useDeleteMetaApp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMetaApp,
    onSuccess: (status) => {
      qc.setQueryData(igKeys.status(), status);
      toast.success("Your Meta app was removed");
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't remove the Meta app.")),
  });
}

/** Sends the browser to Facebook Login. */
export function useStartConnect() {
  return useMutation({
    mutationFn: getAuthorizeUrl,
    onSuccess: (url) => {
      window.location.assign(url);
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't start the Instagram login.")),
  });
}

export function useConnectAccounts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pendingId, pageIds }: { pendingId: string; pageIds: string[] }) =>
      connectAccounts(pendingId, pageIds),
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: igKeys.accounts() });
      toast.success(
        saved.length === 1 ? `Connected @${saved[0].username}` : `Connected ${saved.length} Instagram accounts`,
      );
    },
  });
}

export function useRefreshAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => refreshAccount(id),
    onSuccess: (account: Account) => {
      qc.setQueryData(igKeys.account(account.id), account);
      void qc.invalidateQueries({ queryKey: igKeys.accounts() });
      if (account.status === "needs_reconnect") toast.error("This account needs to be reconnected.");
      else if (account.last_error) toast.warning(account.last_error);
      else toast.success(`@${account.username} is healthy`);
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't check this account.")),
  });
}

export function useDisconnectAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, deleteData }: { id: string; deleteData: boolean }) => disconnectAccount(id, deleteData),
    onSuccess: (_void, { id, deleteData }) => {
      if (deleteData) qc.removeQueries({ queryKey: igKeys.account(id) });
      else void qc.invalidateQueries({ queryKey: igKeys.account(id) });
      void qc.invalidateQueries({ queryKey: igKeys.accounts() });
      toast.success(deleteData ? "Account removed with its data" : "Account disconnected");
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't disconnect this account.")),
  });
}

/* ---- DM inbox (Phase 3) ---- */

/** Polls every 5 s while the tab is visible (TanStack skips background intervals). */
const POLL_MS = 5_000;

export function useConversations(filters: ConversationFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: igKeys.conversations(filters),
    queryFn: ({ signal, pageParam }) => listConversations({ ...filters, cursor: pageParam, limit: 30 }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    refetchInterval: POLL_MS,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: igKeys.conversation(id ?? ""),
    queryFn: ({ signal }) => getConversation(id as string, signal),
    enabled: Boolean(id),
    refetchInterval: POLL_MS,
  });
}

/** Pages run newest → oldest; each page's items are oldest → newest. */
export function useMessages(conversationId: string | null) {
  return useInfiniteQuery({
    queryKey: igKeys.messages(conversationId ?? ""),
    queryFn: ({ signal, pageParam }) =>
      listMessages(conversationId as string, { before: pageParam ?? undefined, limit: 50 }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.has_more && last.items.length > 0 ? last.items[0].id : undefined),
    enabled: Boolean(conversationId),
    refetchInterval: POLL_MS,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markConversationRead(id),
    onSuccess: (conv: Conversation) => {
      qc.setQueryData(igKeys.conversation(conv.id), conv);
      void qc.invalidateQueries({ queryKey: igKeys.conversationsAll() });
    },
  });
}

/* ---- Contact notes ---- */

export function useContactNotes(contactId: string) {
  return useQuery({
    queryKey: igKeys.notes(contactId),
    queryFn: ({ signal }) => listContactNotes(contactId, signal),
  });
}

export function useNoteCategories() {
  return useQuery({
    queryKey: igKeys.noteCategories(),
    queryFn: ({ signal }) => listNoteCategories(signal),
    staleTime: 5 * 60_000,
  });
}

export function useCreateNoteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createNoteCategory(name),
    onSuccess: (category: NoteCategory) => {
      qc.setQueryData<NoteCategory[]>(igKeys.noteCategories(), (old) =>
        old?.some((c) => c.id === category.id)
          ? old
          : [...(old ?? []), category].sort((a, b) => a.name.localeCompare(b.name)),
      );
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't add the category.")),
  });
}

export function useCreateContactNote(contactId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactNoteInput) => createContactNote(contactId, input),
    onSuccess: (note: ContactNote) => {
      qc.setQueryData<ContactNote[]>(igKeys.notes(contactId), (old) => [...(old ?? []), note]);
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't add the note.")),
  });
}

export function useUpdateContactNote(contactId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<ContactNoteInput> & { id: string }) => updateContactNote(id, input),
    onSuccess: (note: ContactNote) => {
      qc.setQueryData<ContactNote[]>(igKeys.notes(contactId), (old) =>
        old?.map((n) => (n.id === note.id ? note : n)),
      );
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't save the note.")),
  });
}

export function useDeleteContactNote(contactId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteContactNote(id),
    onSuccess: (_: void, id: string) => {
      qc.setQueryData<ContactNote[]>(igKeys.notes(contactId), (old) => old?.filter((n) => n.id !== id));
      toast.success("Note deleted");
    },
    onError: (error) => toast.error(messageFor(error, "Couldn't delete the note.")),
  });
}
