import { Badge } from "@/shared/ui/Badge";
import type { AccountStatus } from "../schemas";

const STATUS: Record<AccountStatus, { label: string; variant: "success" | "warning" | "neutral" }> = {
  connected: { label: "Connected", variant: "success" },
  needs_reconnect: { label: "Needs reconnect", variant: "warning" },
  disconnected: { label: "Disconnected", variant: "neutral" },
};

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
