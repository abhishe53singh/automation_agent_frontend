import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, Phone, Users } from "lucide-react";

import { Card } from "@/shared/ui/Card";
import type { Business } from "../schemas";
import { AiBadge, BusinessStatusBadge, RoleBadge } from "./StatusBadges";

export function BusinessCard({ business }: { business: Business }) {
  const href = `/tools/whatsapp/b/${business.id}/overview` as Route;
  return (
    <Card className="group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">
            <Link href={href} className="after:absolute after:inset-0 focus:outline-none">
              {business.name}
            </Link>
          </h3>
          <p className="truncate text-xs text-muted-foreground">{business.industry || "No industry set"}</p>
        </div>
        <RoleBadge role={business.my_role} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <BusinessStatusBadge status={business.status} />
        <AiBadge enabled={business.ai_enabled} />
      </div>

      <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <Phone className="h-3.5 w-3.5" aria-hidden />
            {business.number_count} {business.number_count === 1 ? "number" : "numbers"}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {business.member_count} {business.member_count === 1 ? "member" : "members"}
          </span>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </div>
    </Card>
  );
}
