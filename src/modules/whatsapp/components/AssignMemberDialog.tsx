"use client";

import * as React from "react";

import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import { useAssignMember, useBusinesses } from "../hooks";
import type { MemberRole } from "../schemas";

const ROLE_HELP: Record<MemberRole, string> = {
  manager: "Replies to customers and tunes this chat's AI, knowledge and handoff rules.",
  agent: "Replies to customers and handles handoffs. Can't change settings.",
  viewer: "Read-only: sees conversations and analytics.",
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-fill when adding chats to an existing member. */
  email?: string;
}

/** Owner-only: give an email access to one or more business chats. */
export function AssignMemberDialog({ open, onOpenChange, email: presetEmail }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={presetEmail ? `Add chats for ${presetEmail}` : "Assign a member"}
      description="They sign in with this email and see only the chats you pick. Assigning an email that already has chats just adds more."
    >
      {/* Mounted only while open, so every opening starts with a fresh form. */}
      {open ? (
        <AssignMemberForm presetEmail={presetEmail} onClose={() => onOpenChange(false)} />
      ) : null}
    </Dialog>
  );
}

function AssignMemberForm({ presetEmail, onClose }: { presetEmail?: string; onClose: () => void }) {
  const { data: businesses = [] } = useBusinesses();
  const assign = useAssignMember();
  const [email, setEmail] = React.useState(presetEmail ?? "");
  const [selected, setSelected] = React.useState<string[]>(() =>
    businesses.length === 1 ? [businesses[0].id] : [],
  );
  const [role, setRole] = React.useState<MemberRole>("manager");

  const emailOk = EMAIL_RE.test(email.trim());
  const canSubmit = emailOk && selected.length > 0 && !assign.isPending;

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const ok = await assign
      .mutateAsync({
        email: email.trim().toLowerCase(),
        business_ids: selected,
        role,
        number_scope: "all",
      })
      .then(
        () => true,
        () => false,
      );
    if (ok) onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={Boolean(presetEmail)}
        error={email && !emailOk ? "Enter a valid email" : undefined}
        autoFocus={!presetEmail}
        required
      />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">Business chats</legend>
        {businesses.length === 0 ? (
          <p className="text-xs text-muted-foreground">Add a business first.</p>
        ) : (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-border p-2">
            {businesses.map((b) => (
              <label
                key={b.id}
                className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted/40"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(b.id)}
                  onChange={() => toggle(b.id)}
                />
                <span className="truncate">{b.name}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div>
        <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>
          <option value="manager">Manager</option>
          <option value="agent">Agent</option>
          <option value="viewer">Viewer</option>
        </Select>
        <p className="mt-1 text-xs text-muted-foreground">{ROLE_HELP[role]}</p>
      </div>

      <p className="text-xs text-muted-foreground">
        Access covers all of each business&apos;s numbers. Limiting someone to specific numbers
        arrives with numbers in Phase 2.
      </p>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!canSubmit} loading={assign.isPending}>
          Assign
        </Button>
      </div>
    </form>
  );
}
