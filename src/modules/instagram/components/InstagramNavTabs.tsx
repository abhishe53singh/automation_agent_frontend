"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { CalendarClock, Camera, Inbox, KeyRound, LayoutDashboard } from "lucide-react";

import { cn } from "@/shared/lib/cn";

const TABS = [
  { label: "Overview", href: "/tools/instagram", icon: LayoutDashboard },
  { label: "Accounts", href: "/tools/instagram/accounts", icon: KeyRound },
  { label: "DM Inbox", href: "/tools/instagram/inbox", icon: Inbox },
  { label: "Posts", href: "/tools/instagram/posts", icon: CalendarClock },
] as const;

export function InstagramNavTabs() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/tools/instagram"
      ? pathname === href
      : href === "/tools/instagram/accounts"
        ? pathname.startsWith(href) || pathname.startsWith("/tools/instagram/a/") || pathname.startsWith("/tools/instagram/connect")
        : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">Instagram</h2>
          <p className="hidden text-xs text-muted-foreground sm:block">
            AI replies to your DMs and scheduled posts, for every profile you connect
          </p>
        </div>
      </div>

      <nav aria-label="Instagram navigation" className="scrollbar-none flex items-center gap-1 overflow-x-auto px-4 sm:px-6">
        {TABS.map((tab) => {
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
