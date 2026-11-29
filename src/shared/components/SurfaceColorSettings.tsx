"use client";

import { RotateCcw } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { useMe, useUpdateSurfaceColors } from "@/modules/users/hooks";
import { isApiError } from "@/shared/lib/api";
import { cn } from "@/shared/lib/cn";
import {
  SURFACE_KEYS,
  type SurfaceColors,
  type SurfaceKey,
  applySurfaceColors,
  cacheSurfaceColors,
  defaultSurfaceHex,
  normalizeHex,
  relativeLuminance,
  sanitizeSurfaceColors,
} from "@/shared/lib/surfaceColors";
import { Button } from "@/shared/ui/Button";
import { Skeleton } from "@/shared/ui/Skeleton";

const MODES = [
  {
    mode: "light",
    title: "Light theme",
    fields: [
      { key: "light_bg", label: "Background" },
      { key: "light_card", label: "Cards" },
    ],
    // Text is dark here: warn when a surface gets too dark to read on.
    unreadable: (hex: string) => relativeLuminance(hex) < 0.23,
    warning: "Quite dark for light mode; dark text may be hard to read.",
  },
  {
    mode: "dark",
    title: "Dark theme",
    fields: [
      { key: "dark_bg", label: "Background" },
      { key: "dark_card", label: "Cards" },
    ],
    unreadable: (hex: string) => relativeLuminance(hex) > 0.17,
    warning: "Quite light for dark mode; light text may be hard to read.",
  },
] as const satisfies ReadonlyArray<{
  mode: string;
  title: string;
  fields: ReadonlyArray<{ key: SurfaceKey; label: string }>;
  unreadable: (hex: string) => boolean;
  warning: string;
}>;

/** How long a burst of picker drags waits before saving to the account. */
const SAVE_DELAY_MS = 500;

/**
 * Page background and card color for light and dark mode (color picker or
 * hex), saved to the signed-in account. Unset surfaces use the stock colors.
 */
export function SurfaceColorSettings() {
  const me = useMe();
  const save = useUpdateSurfaceColors();
  const saved = React.useMemo(
    () => sanitizeSurfaceColors(me.data?.surface_colors),
    [me.data?.surface_colors],
  );

  // Local edits preview instantly; the account save is debounced so dragging
  // the native picker does not fire a request per pixel.
  const [draft, setDraft] = React.useState<SurfaceColors | null>(null);
  const colors = draft ?? saved;
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const [defaults, setDefaults] = React.useState<Partial<Record<SurfaceKey, string>>>({});
  React.useEffect(() => {
    // Computed stock colors exist only in the browser: read after mount.
    const d: Partial<Record<SurfaceKey, string>> = {};
    for (const key of SURFACE_KEYS) d[key] = defaultSurfaceHex(key) ?? undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDefaults(d);
  }, []);

  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const persist = (next: SurfaceColors) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const payload = Object.keys(next).length ? next : null;
      save.mutate(payload, {
        onSuccess: (user) => {
          cacheSurfaceColors(sanitizeSurfaceColors(user.surface_colors));
          setDraft(null);
        },
        onError: (error) => {
          // Roll the preview back to what the account actually has.
          setDraft(null);
          applySurfaceColors(saved);
          toast.error(isApiError(error) ? error.message : "Could not save your colors.");
        },
      });
    }, SAVE_DELAY_MS);
  };

  const update = (key: SurfaceKey, value: string | null) => {
    const next = { ...colors };
    if (value) next[key] = value;
    else delete next[key];
    setDraft(next);
    applySurfaceColors(next);
    persist(next);
  };

  const resetAll = () => {
    setDraft({});
    applySurfaceColors({});
    persist({});
  };

  if (me.isPending) return <Skeleton className="h-40 w-full" />;
  if (me.error) {
    return (
      <p className="text-sm text-muted-foreground">
        Could not load your colors.{" "}
        <button
          type="button"
          onClick={() => void me.refetch()}
          className="text-primary hover:underline"
        >
          Try again
        </button>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        {MODES.map(({ mode, title, fields, unreadable, warning }) => {
          const warn = fields.some(({ key }) => {
            const v = colors[key];
            return v ? unreadable(v) : false;
          });
          return (
            <fieldset key={mode} className="space-y-3 rounded-md border border-border p-3">
              <legend className="px-1 text-sm font-medium text-foreground">{title}</legend>
              {fields.map(({ key, label }) => (
                <ColorField
                  key={key}
                  label={label}
                  value={colors[key]}
                  fallback={defaults[key]}
                  onChange={(v) => update(key, v)}
                />
              ))}
              {warn ? <p className="text-xs text-warning">{warning}</p> : null}
            </fieldset>
          );
        })}
      </div>
      <div className="flex min-h-8 items-center gap-3">
        {Object.keys(colors).length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={resetAll}>
            <RotateCcw className="size-4" />
            Reset to default colors
          </Button>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {save.isPending ? "Saving…" : "Saved to your account."}
        </span>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value: string | undefined;
  fallback: string | undefined;
  onChange: (value: string | null) => void;
}) {
  const shown = value ?? fallback ?? "#ffffff";
  const [text, setText] = React.useState(shown);
  const [invalid, setInvalid] = React.useState(false);
  const id = React.useId();

  // Mirror external changes (picker, reset, account refresh) into the text box.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setText(shown);
    setInvalid(false);
  }, [shown]);

  const commit = () => {
    const hex = normalizeHex(text);
    if (!hex) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (hex !== shown) onChange(hex);
    else setText(hex);
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="w-24 shrink-0 text-sm text-muted-foreground">
        {label}
      </label>
      <input
        type="color"
        aria-label={`${label} color picker`}
        value={shown}
        onChange={(e) => onChange(e.target.value.toLowerCase())}
        className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
      />
      <input
        id={id}
        type="text"
        spellCheck={false}
        maxLength={7}
        value={text}
        aria-invalid={invalid || undefined}
        title={invalid ? "Use a hex code like #1e293b or #fff" : undefined}
        onChange={(e) => {
          setText(e.target.value);
          setInvalid(false);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
        className={cn(
          "h-8 w-24 rounded-md border bg-background px-2 font-mono text-sm text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          invalid ? "border-destructive" : "border-input",
        )}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("size-7", !value && "invisible")}
        aria-label={`Reset ${label.toLowerCase()} to default`}
        title="Reset to default"
        onClick={() => onChange(null)}
      >
        <RotateCcw className="size-3.5" />
      </Button>
    </div>
  );
}
