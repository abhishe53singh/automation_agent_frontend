"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { DAYS, type BusinessHours, type Day } from "../schemas";

const DAY_LABEL: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

interface Props {
  /** null = open 24/7 */
  value: BusinessHours | null;
  onChange: (value: BusinessHours | null) => void;
  disabled?: boolean;
}

const timeInput =
  "h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50";

/** Opening hours per weekday; several ranges per day (e.g. lunch break). */
export function BusinessHoursEditor({ value, onChange, disabled }: Props) {
  const alwaysOpen = value === null;
  const hours: BusinessHours = value ?? {};

  const setDay = (day: Day, ranges: [string, string][]) => {
    const next = { ...hours };
    if (ranges.length) next[day] = ranges;
    else delete next[day];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={alwaysOpen}
          disabled={disabled}
          onChange={(e) =>
            onChange(e.target.checked ? null : { mon: [["09:00", "18:00"]], tue: [["09:00", "18:00"]], wed: [["09:00", "18:00"]], thu: [["09:00", "18:00"]], fri: [["09:00", "18:00"]] })
          }
        />
        Open 24/7 (no after-hours messages)
      </label>

      {alwaysOpen ? null : (
        <div className="divide-y divide-border rounded-lg border border-border">
          {DAYS.map((day) => {
            const ranges = hours[day] ?? [];
            return (
              <div key={day} className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center">
                <span className="w-24 shrink-0 text-xs font-medium text-foreground">{DAY_LABEL[day]}</span>
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {ranges.length === 0 ? <span className="text-xs text-muted-foreground">Closed</span> : null}
                  {ranges.map(([start, end], i) => (
                    <span key={i} className="flex items-center gap-1">
                      <input
                        type="time"
                        aria-label={`${DAY_LABEL[day]} opens`}
                        className={timeInput}
                        value={start}
                        disabled={disabled}
                        onChange={(e) => setDay(day, ranges.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))}
                      />
                      <span className="text-xs text-muted-foreground">–</span>
                      <input
                        type="time"
                        aria-label={`${DAY_LABEL[day]} closes`}
                        className={timeInput}
                        value={end}
                        disabled={disabled}
                        onChange={(e) => setDay(day, ranges.map((r, j) => (j === i ? [r[0], e.target.value] : r)))}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Remove time range"
                        disabled={disabled}
                        onClick={() => setDay(day, ranges.filter((_, j) => j !== i))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  ))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    disabled={disabled || ranges.length >= 4}
                    onClick={() => setDay(day, [...ranges, ranges.length ? ["14:00", "18:00"] : ["09:00", "18:00"]])}
                  >
                    <Plus className="h-3.5 w-3.5" /> {ranges.length ? "Add range" : "Open"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
