"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Checkbox } from "@/shared/ui/Checkbox";
import type { PendingConnect } from "../schemas";
import { ProfileAvatar } from "./ProfileAvatar";

const compact = new Intl.NumberFormat(undefined, { notation: "compact" });

/** Choose which of the logged-in person's Pages (with linked Instagram) to connect. */
export function PagePicker({
  pending,
  saving,
  error,
  onConnect,
  onCancel,
}: {
  pending: PendingConnect;
  saving: boolean;
  error: string | null;
  onConnect: (pageIds: string[]) => void;
  onCancel: () => void;
}) {
  const connectable = pending.pages.filter((p) => p.can_connect);
  const [picked, setPicked] = React.useState<Set<string>>(
    () => new Set(connectable.length === 1 ? [connectable[0].page_id] : []),
  );

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      {pending.missing_scopes.length ? (
        <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-foreground">
            Some permissions weren&apos;t granted: <strong>{pending.missing_scopes.join(", ")}</strong>. You can still
            connect, but those features won&apos;t work until you reconnect and allow them.
          </p>
        </div>
      ) : null}

      {pending.pages.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">
          No Facebook Pages were shared with this app. Start again and select the Page your Instagram account is
          linked to on the Facebook screen.
        </Card>
      ) : (
        <ul className="space-y-2">
          {pending.pages.map((page) => {
            const checked = picked.has(page.page_id);
            return (
              <li key={page.page_id}>
                <label
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border p-3",
                    page.can_connect ? "cursor-pointer hover:bg-muted/30" : "cursor-not-allowed opacity-60",
                    checked && "border-primary/60 bg-primary/5",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={!page.can_connect || saving}
                    onCheckedChange={() => toggle(page.page_id)}
                    aria-label={`Connect ${page.username ? `@${page.username}` : page.page_name}`}
                  />
                  <ProfileAvatar src={page.profile_picture_url} name={page.name || page.username || page.page_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {page.username ? `@${page.username}` : "No Instagram account"}
                      {page.followers_count != null ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {compact.format(page.followers_count)} followers
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">Facebook Page: {page.page_name}</p>
                    {page.reason ? (
                      <p
                        className={cn(
                          "mt-0.5 text-xs",
                          page.state === "yours" ? "text-muted-foreground" : "text-warning",
                        )}
                      >
                        {page.state === "yours" ? <CheckCircle2 className="mr-1 inline h-3 w-3" aria-hidden /> : null}
                        {page.reason}
                      </p>
                    ) : null}
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={() => onConnect([...picked])} disabled={saving || picked.size === 0}>
          {saving ? "Connecting…" : picked.size > 1 ? `Connect ${picked.size} accounts` : "Connect account"}
        </Button>
      </div>
    </div>
  );
}
