import { Bot, BotOff } from "lucide-react";

import { Badge } from "@/shared/ui/Badge";
import type { Business } from "../schemas";

const STATUS: Record<Business["status"], { label: string; variant: "neutral" | "success" | "warning" | "info" }> = {
  setup: { label: "Setting up", variant: "info" },
  active: { label: "Live", variant: "success" },
  paused: { label: "Paused", variant: "warning" },
  archived: { label: "Archived", variant: "neutral" },
};

export function BusinessStatusBadge({ status }: { status: Business["status"] }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function AiBadge({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <Badge variant="primary" className="gap-1">
      <Bot className="h-3 w-3" aria-hidden /> AI on
    </Badge>
  ) : (
    <Badge variant="neutral" className="gap-1">
      <BotOff className="h-3 w-3" aria-hidden /> AI off
    </Badge>
  );
}

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  manager: "Manager",
  agent: "Agent",
  viewer: "Viewer",
};

export function RoleBadge({ role }: { role: string }) {
  return <Badge variant={role === "owner" ? "primary" : "neutral"}>{ROLE_LABEL[role] ?? role}</Badge>;
}
