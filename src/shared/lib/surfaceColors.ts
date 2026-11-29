/**
 * Custom page background and card colors, per light/dark mode, per account.
 *
 * The account (`users.surface_colors`, via /api/users/me) is the source of
 * truth. localStorage only caches the signed-in user's colors so the boot
 * script can paint them before React loads; SurfaceColorsSync refreshes the
 * cache from the account and logout clears it.
 *
 * Colors apply as `--user-*` custom properties on <html>. theme.css reads them
 * with a fallback to its own defaults, so a missing value is the stock look.
 * The defaults themselves stay in theme.css; this file holds no colors.
 */

export const SURFACE_COLORS_STORAGE_KEY = "surface-colors";

export type SurfaceKey = "light_bg" | "light_card" | "dark_bg" | "dark_card";
export type SurfaceColors = Partial<Record<SurfaceKey, string>>;

export const SURFACE_KEYS: SurfaceKey[] = ["light_bg", "light_card", "dark_bg", "dark_card"];

/** Surface key -> CSS variable set on <html> / theme.css default it falls back to. */
export const SURFACE_VARS: Record<SurfaceKey, { user: string; fallback: string }> = {
  light_bg: { user: "--user-light-bg", fallback: "--default-light-bg" },
  light_card: { user: "--user-light-card", fallback: "--default-light-card" },
  dark_bg: { user: "--user-dark-bg", fallback: "--default-dark-bg" },
  dark_card: { user: "--user-dark-card", fallback: "--default-dark-card" },
};

const HEX6 = /^#[0-9a-f]{6}$/i;

/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc"; returns "#aabbcc" or null. */
export function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/./g, (c) => c + c);
  return /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : null;
}

/** Keeps only valid #rrggbb values for known keys. */
export function sanitizeSurfaceColors(value: unknown): SurfaceColors {
  const out: SurfaceColors = {};
  if (value && typeof value === "object") {
    for (const key of SURFACE_KEYS) {
      const color = (value as Record<string, unknown>)[key];
      if (typeof color === "string" && HEX6.test(color)) out[key] = color.toLowerCase();
    }
  }
  return out;
}

export function applySurfaceColors(colors: SurfaceColors): void {
  const style = document.documentElement.style;
  for (const key of SURFACE_KEYS) {
    const value = colors[key];
    if (value && HEX6.test(value)) style.setProperty(SURFACE_VARS[key].user, value);
    else style.removeProperty(SURFACE_VARS[key].user);
  }
}

/** Apply colors now and cache them for the next page load's boot script. */
export function cacheSurfaceColors(colors: SurfaceColors): void {
  try {
    if (Object.keys(colors).length === 0) {
      window.localStorage.removeItem(SURFACE_COLORS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SURFACE_COLORS_STORAGE_KEY, JSON.stringify(colors));
    }
  } catch {
    // Storage blocked: colors still apply, just not before first paint.
  }
  applySurfaceColors(colors);
}

/** Back to the stock colors (logout). */
export function clearSurfaceColors(): void {
  cacheSurfaceColors({});
}

/**
 * Inline <head> script: applies the cached colors before first paint so the
 * page never flashes the stock surfaces. Only strict #rrggbb values apply.
 */
export const SURFACE_COLORS_BOOT_SCRIPT = `(function(){try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(
  SURFACE_COLORS_STORAGE_KEY,
)})||"{}");var m=${JSON.stringify(
  Object.fromEntries(SURFACE_KEYS.map((k) => [k, SURFACE_VARS[k].user])),
)};for(var k in m){var v=c&&c[k];if(typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v))document.documentElement.style.setProperty(m[k],v);}}catch(e){}})();`;

/** Resolves any CSS color (oklch included) to #rrggbb via a 1px canvas. */
export function cssColorToHex(color: string): string | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || !color) return null;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  } catch {
    return null;
  }
}

/** Stock (theme.css) color for a surface, as hex, for showing in the picker. */
export function defaultSurfaceHex(key: SurfaceKey): string | null {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(SURFACE_VARS[key].fallback)
    .trim();
  return cssColorToHex(value);
}

/** WCAG relative luminance of a #rrggbb color (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
