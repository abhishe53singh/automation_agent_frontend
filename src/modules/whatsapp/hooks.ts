"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { isApiError } from "@/shared/lib/api";
import {
  assignMember,
  createBusiness,
  deleteAssignment,
  deleteBusiness,
  deleteMember,
  getBusiness,
  getBusinessTeam,
  getMyChats,
  listBusinesses,
  listMembers,
  listWorkspaces,
  setMemberStatus,
  updateAssignment,
  updateBusiness,
  waKeys,
} from "./api";
import type { AssignMemberInput, BusinessInput, Capability, MemberRole, Workspace } from "./schemas";
import { setStoredWorkspace, useStoredWorkspace } from "./workspace";

function messageFor(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback;
}

// --- Workspace -----------------------------------------------------------------

export function useWorkspaces() {
  return useQuery({
    queryKey: waKeys.workspaces(),
    queryFn: ({ signal }) => listWorkspaces(signal),
    staleTime: 60_000,
  });
}

export interface ActiveWorkspace {
  /** Owner tenant id sent as X-WA-Workspace; null = own workspace. */
  ws: string | null;
  workspace: Workspace | undefined;
  workspaces: Workspace[];
  isLoading: boolean;
  select: (tenantId: string) => void;
}

/**
 * The workspace this browser acts in: the stored choice if still valid, else
 * the own workspace — or, for someone who owns nothing but manages chats for
 * others, their first member workspace.
 */
export function useActiveWorkspace(): ActiveWorkspace {
  const stored = useStoredWorkspace();
  const { data: workspaces = [], isLoading } = useWorkspaces();

  const own = workspaces.find((w) => w.is_owner);
  const storedValid = stored ? workspaces.find((w) => w.tenant_id === stored) : undefined;
  const fallback =
    own && own.business_count === 0 ? workspaces.find((w) => !w.is_owner) ?? own : own;
  const workspace = storedValid ?? fallback;

  React.useEffect(() => {
    // Drop a stale choice (membership removed) once we know the real list.
    if (!isLoading && stored && workspaces.length > 0 && !storedValid) setStoredWorkspace(null);
  }, [isLoading, stored, storedValid, workspaces.length]);

  const select = React.useCallback(
    (tenantId: string) => setStoredWorkspace(own && tenantId === own.tenant_id ? null : tenantId),
    [own],
  );

  return {
    ws: workspace && !workspace.is_owner ? workspace.tenant_id : null,
    workspace,
    workspaces,
    isLoading,
    select,
  };
}

export function useMyChats() {
  const { ws, isLoading: wsLoading } = useActiveWorkspace();
  return useQuery({
    queryKey: waKeys.chats(ws),
    queryFn: ({ signal }) => getMyChats(ws, signal),
    enabled: !wsLoading,
    staleTime: 30_000,
  });
}

/** Owner-only workspace capabilities (manage accounts, members, ...). */
export function useIsWorkspaceOwner(): boolean | undefined {
  const { data } = useMyChats();
  return data?.is_owner;
}

// --- Businesses ----------------------------------------------------------------

export function useBusinesses() {
  const { ws, isLoading: wsLoading } = useActiveWorkspace();
  return useQuery({
    queryKey: waKeys.businesses(ws),
    queryFn: ({ signal }) => listBusinesses(ws, signal),
    enabled: !wsLoading,
    staleTime: 30_000,
  });
}

export function useBusiness(id: string) {
  const { ws, isLoading: wsLoading } = useActiveWorkspace();
  return useQuery({
    queryKey: waKeys.business(ws, id),
    queryFn: ({ signal }) => getBusiness(ws, id, signal),
    enabled: !wsLoading && Boolean(id),
    staleTime: 30_000,
    retry: (count, err) => !(isApiError(err) && (err.status === 404 || err.status === 403)) && count < 2,
  });
}

/** Whether the caller's role on `business` includes `cap` (UI hint; the API enforces). */
export function hasCap(business: { my_capabilities: string[] } | undefined, cap: Capability): boolean {
  return Boolean(business?.my_capabilities.includes(cap));
}

function useInvalidateScope() {
  const queryClient = useQueryClient();
  const { ws } = useActiveWorkspace();
  return React.useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: waKeys.scope(ws) });
    void queryClient.invalidateQueries({ queryKey: waKeys.workspaces() });
  }, [queryClient, ws]);
}

export function useCreateBusiness() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (input: BusinessInput) => createBusiness(ws, input),
    onSuccess: (row) => {
      invalidate();
      toast.success(`Business "${row.name}" created.`);
    },
    onError: (err) => toast.error(messageFor(err, "Could not create the business.")),
  });
}

export function useUpdateBusiness(id: string) {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (patch: BusinessInput) => updateBusiness(ws, id, patch),
    onSuccess: () => {
      invalidate();
      toast.success("Saved.");
    },
    onError: (err) => toast.error(messageFor(err, "Could not save the business.")),
  });
}

export function useDeleteBusiness() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (id: string) => deleteBusiness(ws, id),
    onSuccess: () => {
      invalidate();
      toast.success("Business deleted.");
    },
    onError: (err) => toast.error(messageFor(err, "Could not delete the business.")),
  });
}

export function useBusinessTeam(id: string) {
  const { ws, isLoading: wsLoading } = useActiveWorkspace();
  return useQuery({
    queryKey: waKeys.team(ws, id),
    queryFn: ({ signal }) => getBusinessTeam(ws, id, signal),
    enabled: !wsLoading && Boolean(id),
    staleTime: 30_000,
  });
}

// --- Members (owner only) ------------------------------------------------------

export function useMembers(enabled = true) {
  const { ws, isLoading: wsLoading } = useActiveWorkspace();
  return useQuery({
    queryKey: waKeys.members(ws),
    queryFn: ({ signal }) => listMembers(ws, signal),
    enabled: enabled && !wsLoading,
    staleTime: 30_000,
  });
}

export function useAssignMember() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (input: AssignMemberInput) => assignMember(ws, input),
    onSuccess: (m) => {
      invalidate();
      toast.success(
        m.status === "invited"
          ? `${m.email} saved — they get access once they sign up with this email.`
          : `${m.email} can now manage the selected chats.`,
      );
    },
    onError: (err) => toast.error(messageFor(err, "Could not assign the member.")),
  });
}

export function useSetMemberStatus() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "active" | "disabled" }) => setMemberStatus(ws, id, status),
    onSuccess: (m) => {
      invalidate();
      toast.success(m.status === "disabled" ? `${m.email} disabled.` : `${m.email} re-enabled.`);
    },
    onError: (err) => toast.error(messageFor(err, "Could not update the member.")),
  });
}

export function useDeleteMember() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (id: string) => deleteMember(ws, id),
    onSuccess: () => {
      invalidate();
      toast.success("Member removed.");
    },
    onError: (err) => toast.error(messageFor(err, "Could not remove the member.")),
  });
}

export function useUpdateAssignment() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: MemberRole }) => updateAssignment(ws, id, { role }),
    onSuccess: () => {
      invalidate();
      toast.success("Role updated.");
    },
    onError: (err) => toast.error(messageFor(err, "Could not update the role.")),
  });
}

export function useDeleteAssignment() {
  const { ws } = useActiveWorkspace();
  const invalidate = useInvalidateScope();
  return useMutation({
    mutationFn: (id: string) => deleteAssignment(ws, id),
    onSuccess: () => {
      invalidate();
      toast.success("Access to that chat removed.");
    },
    onError: (err) => toast.error(messageFor(err, "Could not remove the assignment.")),
  });
}
