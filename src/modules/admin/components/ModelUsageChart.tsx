"use client";

import * as React from "react";

import type { ModelUsage } from "../api";
import { formatCost, formatTokens, formatTokensCompact } from "../format";
import { cn } from "@/shared/lib/cn";

export type UsageMetric = "tokens" | "cost";

const TOP_N = 10;

function valueOf(row: ModelUsage, metric: UsageMetric): number {
  return metric === "tokens" ? row.total_tokens : row.cost;
}

function label(row: ModelUsage, metric: UsageMetric): string {
  return metric === "tokens" ? formatTokensCompact(row.total_tokens) : formatCost(row.cost);
}

/**
 * Model-wise usage as a ranked horizontal bar chart: one measure at a time
 * (tokens OR cost; never two scales on one axis), one hue (series slot 1,
 * validated for light and dark), bars <= 16px with a rounded data end.
 * Every row is a hover/focus target with the full breakdown; a table view
 * carries the same numbers for screen readers and exact reading.
 */
export function ModelUsageChart({
  models,
  metric,
  view,
}: {
  models: ModelUsage[];
  metric: UsageMetric;
  view: "chart" | "table";
}) {
  const [showAll, setShowAll] = React.useState(false);
  const [active, setActive] = React.useState<string | null>(null);

  const sorted = React.useMemo(
    () => [...models].sort((a, b) => valueOf(b, metric) - valueOf(a, metric)),
    [models, metric],
  );
  const rows = showAll ? sorted : sorted.slice(0, TOP_N);
  const max = Math.max(...sorted.map((row) => valueOf(row, metric)), 0);
  const key = (row: ModelUsage) => row.model_id ?? `deleted-${row.model}`;

  if (view === "table") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Token use and cost per model</caption>
          <thead className="text-xs uppercase text-muted-foreground">
            <tr>
              <th scope="col" className="pb-2 pr-4 font-medium">Model</th>
              <th scope="col" className="pb-2 pr-4 text-right font-medium">Input</th>
              <th scope="col" className="pb-2 pr-4 text-right font-medium">Output</th>
              <th scope="col" className="pb-2 pr-4 text-right font-medium">Total tokens</th>
              <th scope="col" className="pb-2 pr-4 text-right font-medium">Cost</th>
              <th scope="col" className="pb-2 text-right font-medium">Calls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sorted.map((row) => (
              <tr key={key(row)}>
                <td className="py-2 pr-4">
                  <p className="font-medium text-foreground">{row.model}</p>
                  {row.provider ? (
                    <p className="text-xs text-muted-foreground">{row.provider}</p>
                  ) : null}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                  {formatTokens(row.input_tokens)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                  {formatTokens(row.output_tokens)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums text-foreground">
                  {formatTokens(row.total_tokens)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums text-foreground">
                  {formatCost(row.cost)}
                </td>
                <td className="py-2 text-right tabular-nums text-muted-foreground">
                  {formatTokens(row.calls)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul
        className="space-y-1"
        aria-label={`${metric === "tokens" ? "Tokens used" : "Cost"} per model`}
      >
        {rows.map((row) => {
          const value = valueOf(row, metric);
          const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 0.8 : 0) : 0;
          const id = key(row);
          const open = active === id;
          return (
            <li
              key={id}
              tabIndex={0}
              aria-label={`${row.model}: ${formatTokens(row.total_tokens)} tokens, ${formatCost(row.cost)}, ${row.calls} calls`}
              onMouseEnter={() => setActive(id)}
              onMouseLeave={() => setActive((current) => (current === id ? null : current))}
              onFocus={() => setActive(id)}
              onBlur={() => setActive((current) => (current === id ? null : current))}
              className={cn(
                "relative grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 rounded-md px-2 py-1.5 outline-none sm:grid-cols-[minmax(0,16rem)_1fr_auto]",
                "focus-visible:ring-2 focus-visible:ring-ring",
                open && "bg-muted/50",
              )}
            >
              <span className="truncate text-sm text-foreground" title={row.model}>
                {row.model}
              </span>
              <span className="relative h-4">
                {/* Baseline on the left, rounded data end on the right. */}
                <span
                  className="absolute inset-y-0 left-0 rounded-r-[4px] bg-[#257de0] dark:bg-[#338ced]"
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="min-w-[4.5rem] text-right text-sm tabular-nums text-foreground">
                {label(row, metric)}
              </span>

              {open ? (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute left-2 top-full z-20 mt-1 w-64 rounded-md border border-border bg-popover p-3 text-xs text-popover-foreground shadow-md"
                >
                  <p className="font-medium text-foreground">{row.model}</p>
                  {row.provider ? <p className="text-muted-foreground">{row.provider}</p> : null}
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
                    <dt className="text-muted-foreground">Total tokens</dt>
                    <dd className="text-right">{formatTokens(row.total_tokens)}</dd>
                    <dt className="text-muted-foreground">Input / output</dt>
                    <dd className="text-right">
                      {formatTokens(row.input_tokens)} / {formatTokens(row.output_tokens)}
                    </dd>
                    <dt className="text-muted-foreground">Cost</dt>
                    <dd className="text-right">{formatCost(row.cost)}</dd>
                    <dt className="text-muted-foreground">Calls</dt>
                    <dd className="text-right">{formatTokens(row.calls)}</dd>
                  </dl>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {sorted.length > TOP_N ? (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="text-sm text-primary hover:underline"
        >
          {showAll ? `Show top ${TOP_N}` : `Show all ${sorted.length} models`}
        </button>
      ) : null}
    </div>
  );
}
