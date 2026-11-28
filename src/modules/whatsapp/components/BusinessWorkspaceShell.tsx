"use client";

import * as React from "react";
import Link from "next/link";
import type { Route } from "next";
import { useParams, usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { hasCap, useBusiness } from "../hooks";
import { CAP, type Business, type Capability } from "../schemas";
import { AiBadge, BusinessStatusBadge, RoleBadge } from "./StatusBadges";

interface SubTab {
  slug: string;
  label: string;
  /** Any one of these capabilities shows the tab; none = everyone. */
  anyOf?: Capability[];
}

/** Role-gated sub-tabs (plan §6.3 / §4.4). The API enforces the same rules. */
const SUB_TABS: SubTab[] = [
  { slug: "overview", label: "Overview" },
  { slug: "inbox", label: "Inbox", anyOf: [CAP.viewConversations] },
  { slug: "agent", label: "AI Agent", anyOf: [CAP.editBusinessSettings] },
  { slug: "knowledge", label: "Knowledge", anyOf: [CAP.editBusinessSettings] },
  { slug: "handoff", label: "Handoff Rules", anyOf: [CAP.editBusinessSettings] },
  { slug: "contacts", label: "Contacts", anyOf: [CAP.editContactTags, CAP.editContacts] },
  { slug: "automations", label: "Automations", anyOf: [CAP.editBusinessSettings] },
  { slug: "templates", label: "Templates", anyOf: [CAP.editBusinessSettings] },
  { slug: "team", label: "Team" },
  { slug: "analytics", label: "Analytics", anyOf: [CAP.viewAnalytics] },
  { slug: "settings", label: "Settings", anyOf: [CAP.editBusinessSettings, CAP.editNumberOverrides] },
];

export function visibleSubTabs(business: Business | undefined): SubTab[] {
  return SUB_TABS.filter((t) => !t.anyOf || t.anyOf.some((c) => hasCap(business, c)));
}

export function useBusinessIdParam(): string {
  const params = useParams<{ businessId: string }>();
  return params.businessId;
}

export function BusinessWorkspaceShell({ children }: { children: React.ReactNode }) {
  const businessId = useBusinessIdParam();
  const pathname = usePathname();
  const { data: business, isLoading, error, refetch } = useBusiness(businessId);

  if (error) {
    return (
      <div className="p-4 sm:p-6">
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const base = `/tools/whatsapp/b/${businessId}`;
  const tabs = visibleSubTabs(business);
  const current = SUB_TABS.find((t) => pathname === `${base}/${t.slug}` || pathname.startsWith(`${base}/${t.slug}/`));
  const allowed = !business || !current || tabs.some((t) => t.slug === current.slug);

  return (
    <div className="flex flex-col">
      <div className="border-b border-border bg-background px-4 pt-4 sm:px-6">
        <Link
          href={"/tools/whatsapp" as Route}
          className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All businesses
        </Link>
        {isLoading || !business ? (
          <Skeleton className="mb-3 h-7 w-64" />
        ) : (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h1 className="mr-1 truncate text-xl font-bold tracking-tight text-foreground">{business.name}</h1>
            <BusinessStatusBadge status={business.status} />
            <AiBadge enabled={business.ai_enabled} />
            <RoleBadge role={business.my_role} />
          </div>
        )}
        <nav aria-label="Business sections" className="scrollbar-none -mb-px flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = current?.slug === t.slug;
            return (
              <Link
                key={t.slug}
                href={`${base}/${t.slug}` as Route}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors",
                  active
                    ? "border-primary font-semibold text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {allowed ? (
        children
      ) : (
        <div className="p-6 text-sm text-muted-foreground">Your role on this business doesn&apos;t include this section.</div>
      )}
    </div>
  );
}
