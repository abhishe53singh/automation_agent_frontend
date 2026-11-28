"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { BarChart2, Building2, Hand, Inbox, KeyRound, MessageCircle, Users } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { useMyChats } from "../hooks";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

interface Tab {
  label: string;
  href: string;
  icon: typeof Building2;
  ownerOnly?: boolean;
}

const TABS: Tab[] = [
  { label: "Businesses", href: "/tools/whatsapp", icon: Building2 },
  { label: "WhatsApp Accounts", href: "/tools/whatsapp/accounts", icon: KeyRound, ownerOnly: true },
  { label: "Members", href: "/tools/whatsapp/members", icon: Users, ownerOnly: true },
  { label: "All Inboxes", href: "/tools/whatsapp/inbox", icon: Inbox },
  { label: "Handoff Queue", href: "/tools/whatsapp/handoffs", icon: Hand },
  { label: "Analytics", href: "/tools/whatsapp/analytics", icon: BarChart2 },
];

export function WhatsAppNavTabs() {
  const pathname = usePathname();
  const { data: me } = useMyChats();
  const isOwner = me?.is_owner ?? false;

  const isActive = (href: string) =>
    href === "/tools/whatsapp"
      ? pathname === href || pathname.startsWith("/tools/whatsapp/b/")
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">WhatsApp</h2>
            <p className="hidden text-xs text-muted-foreground sm:block">
              AI auto-replies with human handoff, for every business you manage
            </p>
          </div>
        </div>
        <WorkspaceSwitcher />
      </div>

      <nav aria-label="WhatsApp navigation" className="scrollbar-none flex items-center gap-1 overflow-x-auto px-4 sm:px-6">
        {TABS.filter((t) => !t.ownerOnly || isOwner).map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href as Route}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-all",
                active
                  ? "font-semibold text-primary"
                  : "rounded-t-md text-muted-foreground hover:bg-muted/40 hover:text-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
              <span>{tab.label}</span>
              {active ? <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full bg-primary" /> : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
