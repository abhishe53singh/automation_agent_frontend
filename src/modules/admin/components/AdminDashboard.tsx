"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";

import type { AdminRange } from "../api";
import { RANGE_LABEL } from "../format";
import { AdminOverview } from "./AdminOverview";
import { AdminUsersTable } from "./AdminUsersTable";
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui";

/**
 * The admin half of the dashboard: a site overview and the users list, both
 * driven by one period filter (Today / Last 7 days / Last 30 days). The
 * "My workspace" tab is the regular dashboard.
 */
export function AdminDashboard({
  workspace,
  initialTab = "overview",
}: {
  /** The regular dashboard, shown as a third tab (only on /dashboard). */
  workspace?: React.ReactNode;
  initialTab?: "overview" | "users";
}) {
  const [tab, setTab] = React.useState<string>(initialTab);
  const [range, setRange] = React.useState<AdminRange>("7d");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
            <Badge variant="primary">
              <ShieldCheck aria-hidden />
              ADMIN
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">Website overview, model usage and users.</p>
        </div>
        {tab !== "workspace" ? (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Period
            <select
              value={range}
              onChange={(event) => setRange(event.target.value as AdminRange)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(RANGE_LABEL) as AdminRange[]).map((key) => (
                <option key={key} value={key}>
                  {RANGE_LABEL[key]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          {workspace ? <TabsTrigger value="workspace">My workspace</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="overview">
          <AdminOverview range={range} />
        </TabsContent>
        <TabsContent value="users">
          <AdminUsersTable range={range} />
        </TabsContent>
        {workspace ? <TabsContent value="workspace">{workspace}</TabsContent> : null}
      </Tabs>
    </div>
  );
}
