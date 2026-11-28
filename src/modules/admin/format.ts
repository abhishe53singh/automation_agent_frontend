import type { AdminRange } from "./api";

export const RANGE_LABEL: Record<AdminRange, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
};

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-US");

/** 1.2M style for tiles and bar labels; exact numbers go in tooltips/tables. */
export function formatTokensCompact(value: number): string {
  return value < 10_000 ? whole.format(value) : compact.format(value);
}

export function formatTokens(value: number): string {
  return whole.format(value);
}

/** Costs are often fractions of a cent, so small values keep more digits. */
export function formatCost(value: number): string {
  if (value === 0) return "$0.00";
  if (Math.abs(value) < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatWhen(iso: string | null): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
