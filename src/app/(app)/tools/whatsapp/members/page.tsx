"use client";

import * as React from "react";
import { Trash2, UserPlus, Users } from "lucide-react";

import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import {
  useDeleteAssignment,
  useDeleteMember,
  useMembers,
  useMyChats,
  useSetMemberStatus,
  useUpdateAssignment,
} from "@/modules/whatsapp/hooks";
import type { Member, MemberRole } from "@/modules/whatsapp/schemas";
import { AssignMemberDialog } from "@/modules/whatsapp/components/AssignMemberDialog";

const STATUS_BADGE: Record<Member["status"], { label: string; variant: "success" | "info" | "warning" }> = {
  active: { label: "Active", variant: "success" },
  invited: { label: "Not signed up yet", variant: "info" },
  disabled: { label: "Disabled", variant: "warning" },
};

export default function MembersPage() {
  const { data: me, isLoading: meLoading } = useMyChats();
  const isOwner = me?.is_owner ?? false;
  const { data: members, isLoading, error, refetch } = useMembers(isOwner);
  const [assignFor, setAssignFor] = React.useState<{ email?: string } | null>(null);

  if (meLoading) return <Skeleton className="m-6 h-64 rounded-xl" />;
  if (!isOwner) {
    return (
      <div className="p-6 text-sm text-muted-foreground">Only the account owner can manage members.</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Members</h1>
          <p className="text-sm text-muted-foreground">
            Assign people by email to the business chats they manage. One email can manage several chats, with a
            different role on each.
          </p>
        </div>
        <Button className="gap-2" onClick={() => setAssignFor({})}>
          <UserPlus className="h-4 w-4" /> Assign member
        </Button>
      </div>

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading || !members ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10 text-muted-foreground" />}
          title="No members yet"
          description="You're the only one with access. Assign people by email to let them handle customer chats."
          action={
            <Button className="gap-2" onClick={() => setAssignFor({})}>
              <UserPlus className="h-4 w-4" /> Assign member
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {members.map((m) => (
            <MemberRow key={m.id} member={m} onAddChats={() => setAssignFor({ email: m.email })} />
          ))}
        </div>
      )}

      <AssignMemberDialog
        open={assignFor !== null}
        onOpenChange={(open) => !open && setAssignFor(null)}
        email={assignFor?.email}
      />
    </div>
  );
}

function MemberRow({ member, onAddChats }: { member: Member; onAddChats: () => void }) {
  const setStatus = useSetMemberStatus();
  const removeMember = useDeleteMember();
  const updateAssignment = useUpdateAssignment();
  const removeAssignment = useDeleteAssignment();
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const badge = STATUS_BADGE[member.status];

  return (
    <Card className="rounded-xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{member.email}</p>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={badge.variant}>{badge.label}</Badge>
            <span className="text-xs text-muted-foreground">
              {member.assignments.length} {member.assignments.length === 1 ? "chat" : "chats"}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={onAddChats}>
            Add chats
          </Button>
          {member.status !== "invited" ? (
            <Button
              size="sm"
              variant="outline"
              loading={setStatus.isPending}
              onClick={() => setStatus.mutate({ id: member.id, status: member.status === "active" ? "disabled" : "active" })}
            >
              {member.status === "active" ? "Disable" : "Enable"}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" aria-label={`Remove ${member.email}`} onClick={() => setConfirmRemove(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {member.assignments.length ? (
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {member.assignments.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">{a.business_name}</p>
                <p className="text-xs text-muted-foreground">
                  {a.number_scope === "all" ? "All numbers" : `${a.number_ids.length} selected number(s)`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Role on ${a.business_name}`}
                  value={a.role}
                  disabled={updateAssignment.isPending}
                  onChange={(e) => updateAssignment.mutate({ id: a.id, role: e.target.value as MemberRole })}
                  className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="manager">Manager</option>
                  <option value="agent">Agent</option>
                  <option value="viewer">Viewer</option>
                </select>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove access to ${a.business_name}`}
                  disabled={removeAssignment.isPending}
                  onClick={() => removeAssignment.mutate(a.id)}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">No chats assigned — they can&apos;t see anything yet.</p>
      )}

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={`Remove ${member.email}?`}
        description="They lose access to every chat in your workspace immediately."
        confirmLabel="Remove member"
        variant="destructive"
        loading={removeMember.isPending}
        onConfirm={async () => {
          await removeMember.mutateAsync(member.id).catch(() => null);
          setConfirmRemove(false);
        }}
      />
    </Card>
  );
}
