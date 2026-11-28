"use client";

import * as React from "react";

import type { AdminRange } from "../api";
import { formatCost, formatTokens, formatTokensCompact, RANGE_LABEL } from "../format";
import { useAdminDeniedRedirect } from "../guard";
import { useAdminOverview } from "../hooks";
import { ModelUsageChart, type UsageMetric } from "./ModelUsageChart";
import { cn } from "@/shared/lib/cn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/shared/ui";
import { AsyncBoundary } from "@/shared/ui/AsyncBoundary";

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 pt-6">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-foreground">{value}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

/** Two-option segmented switch (a radio group). */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-border p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded px-3 py-1 text-xs font-medium transition-colors",
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function AdminOverview({ range }: { range: AdminRange }) {
  const overview = useAdminOverview(range);
  const [metric, setMetric] = React.useState<UsageMetric>("tokens");
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const data = overview.data;
  const period = RANGE_LABEL[range].toLowerCase();
  // 401 -> login, 403 -> home; never an error card for the wrong person.
  const denied = useAdminDeniedRedirect(overview.error);
  if (denied) return null;

  return (
    <div className={cn("space-y-6", overview.isPlaceholderData && "opacity-70 transition-opacity")}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data ? (
          <>
            <StatTile
              label="Active users · last 7 days"
              value={formatTokens(data.active_users_7d)}
              hint={`of ${formatTokens(data.total_users)} users · signed in, chatted or used AI`}
            />
            <StatTile
              label={`Chats started · ${period}`}
              value={formatTokens(data.chats_started)}
              hint={`${formatTokens(data.active_users_in_range)} users active ${period === "today" ? "today" : `in the ${period}`}`}
            />
            <StatTile
              label={`Tokens · ${period}`}
              value={formatTokensCompact(data.total_tokens)}
              hint={`${formatTokens(data.total_tokens)} across ${data.models.length} models`}
            />
            <StatTile label={`Cost · ${period}`} value={formatCost(data.total_cost)} />
          </>
        ) : (
          Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28 w-full" />)
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>{metric === "tokens" ? "Tokens used by model" : "Cost by model"}</CardTitle>
              <CardDescription>
                {RANGE_LABEL[range]} · every user, all features (chat, agents, email AI). Hover a
                bar for the breakdown.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="Measure"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "tokens", label: "Tokens" },
                  { value: "cost", label: "Cost" },
                ]}
              />
              <Segmented
                label="View"
                value={view}
                onChange={setView}
                options={[
                  { value: "chart", label: "Chart" },
                  { value: "table", label: "Table" },
                ]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <AsyncBoundary
            isPending={overview.isPending}
            error={overview.error}
            isEmpty={(data?.models.length ?? 0) === 0}
            skeleton={
              <div className="space-y-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-6 w-full" />
                ))}
              </div>
            }
            onRetry={() => void overview.refetch()}
            empty={<p className="text-sm text-muted-foreground">No model usage {period === "today" ? "today" : `in the ${period}`}.</p>}
          >
            {data ? <ModelUsageChart models={data.models} metric={metric} view={view} /> : null}
          </AsyncBoundary>
        </CardContent>
      </Card>
    </div>
  );
}
