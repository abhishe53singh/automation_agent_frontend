"use client";

import Link from "next/link";
import type { Route } from "next";
import { UserPlus } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { Badge } from "@/shared/ui/Badge";
import { useBusiness, useBusinessTeam } from "@/modules/whatsapp/hooks";
import { RoleBadge } from "@/modules/whatsapp/components/StatusBadges";
import { useBusinessIdParam } from "@/modules/whatsapp/components/BusinessWorkspaceShell";

export default function BusinessTeamPage() {
  const businessId = useBusinessIdParam();
  const { data: business } = useBusiness(businessId);
  const { data: team, isLoading, error, refetch } = useBusinessTeam(businessId);
  const isOwner = business?.my_role === "owner";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-foreground">Team</h2>
          <p className="text-xs text-muted-foreground">
            People who can manage this business chat. {isOwner ? "" : "Only the account owner can change this list."}
          </p>
        </div>
        {isOwner ? (
          <Button asChild size="sm" className="gap-1.5">
            <Link href={"/tools/whatsapp/members" as Route}>
              <UserPlus className="h-4 w-4" /> Assign people
            </Link>
          </Button>
        ) : null}
      </div>

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading || !team ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : (
        <Card className="divide-y divide-border rounded-xl">
          {team.map((m) => (
            <div key={m.member_id ?? "owner"} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{m.email || "Account owner"}</p>
                <p className="text-xs text-muted-foreground">
                  {m.number_scope === "all" ? "All numbers" : `${m.number_ids.length} selected number(s)`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {m.status !== "active" ? (
                  <Badge variant={m.status === "invited" ? "info" : "warning"}>
                    {m.status === "invited" ? "Not signed up yet" : "Disabled"}
                  </Badge>
                ) : null}
                <RoleBadge role={m.role} />
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
