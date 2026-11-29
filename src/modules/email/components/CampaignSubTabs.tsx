"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileCode2,
  MailCheck,
  Send,
  Inbox,
  Kanban,
  Settings,
  Gauge,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";

interface CampaignSubTabsProps {
  campaignId: string;
  /** Replaces the "Overview" text (the campaign name in the combined bar). */
  overviewLabel?: ReactNode;
  /** Before the tabs (Back). */
  leading?: ReactNode;
  /** After the tabs, at the right end (actions, AI model). */
  trailing?: ReactNode;
}

/**
 * The campaign's single top bar: [leading] tabs ... [trailing]. The first tab
 * (Overview) can carry the campaign name instead of the word "Overview".
 */
export function CampaignSubTabs({ campaignId, overviewLabel, leading, trailing }: CampaignSubTabsProps) {
  const pathname = usePathname();
  const basePath = `/tools/email/campaigns/${campaignId}`;

  const tabs = [
    { label: "Overview", href: basePath, icon: LayoutDashboard, exact: true },
    { label: "Leads", href: `${basePath}/leads`, icon: Users, exact: false },
    { label: "Sequence", href: `${basePath}/template`, icon: FileCode2, exact: false },
    { label: "Mailbox", href: `${basePath}/mailbox`, icon: MailCheck, exact: false },
    { label: "Sends", href: `${basePath}/sends`, icon: Send, exact: false },
    { label: "Inbox", href: `${basePath}/inbox`, icon: Inbox, exact: false },
    { label: "Kanban", href: `${basePath}/kanban`, icon: Kanban, exact: false },
    { label: "Settings", href: `${basePath}/settings`, icon: Settings, exact: false },
    { label: "Usage", href: `${basePath}/usage`, icon: Gauge, exact: false },
  ];

  const isTabActive = (href: string, exact: boolean) => {
    if (exact) {
      return pathname === href || pathname === `${href}/`;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    // Fixed 56px (h-14) so pages below can size themselves to the window
    // with plain CSS (the campaign inbox does: 100dvh minus known heights).
    <div className="flex h-14 items-center gap-2 border-b border-border bg-card/20 px-6">
      {leading ? <div className="flex shrink-0 items-center gap-2">{leading}</div> : null}
      <nav className="flex min-w-0 flex-1 self-stretch space-x-1 overflow-x-auto scrollbar-none" aria-label="Campaign Tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isTabActive(tab.href, tab.exact);

          return (
            <Link
              key={tab.href}
              href={tab.href as Route}
              className={cn(
                "group flex items-center gap-2 border-b-2 px-3.5 text-sm font-medium transition-all whitespace-nowrap",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  active
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {tab.exact && overviewLabel ? overviewLabel : <span>{tab.label}</span>}
            </Link>
          );
        })}
      </nav>
      {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
