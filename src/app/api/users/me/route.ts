import { NextResponse } from "next/server";

import { callUpstream } from "@/server/upstream";
import { HttpError, badRequest, toErrorResponse } from "@/server/errors";

/**
 * GET /api/users/me (.agent/API.md #9) — upstream #9. Unlike /api/session this
 * route is explicit: no session means an explicit 401 envelope.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const { data } = await callUpstream<unknown>({ path: "/users/me" });
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      return toErrorResponse(new HttpError("unauthorized", 401, "Not signed in."));
    }
    return toErrorResponse(error);
  }
}

/**
 * PATCH /api/users/me — the caller's own settings. Only the known fields are
 * forwarded: `model_source` ("platform" | "personal") and
 * `last_n_chat_messages` (1-100, or null for the default) and
 * `surface_colors` ({light_bg, light_card, dark_bg, dark_card}: #rrggbb or
 * null each; null as a whole restores the stock colors).
 */
export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const body = ((await request.json()) ?? {}) as Record<string, unknown>;
    const forward: Record<string, unknown> = {};

    if ("model_source" in body) {
      if (body.model_source !== "platform" && body.model_source !== "personal") {
        throw badRequest("`model_source` must be \"platform\" or \"personal\".");
      }
      forward.model_source = body.model_source;
    }
    if ("last_n_chat_messages" in body) {
      forward.last_n_chat_messages = body.last_n_chat_messages;
    }
    if ("surface_colors" in body) {
      forward.surface_colors = parseSurfaceColors(body.surface_colors);
    }
    if (Object.keys(forward).length === 0) throw badRequest("Nothing to update.");

    const { data } = await callUpstream<unknown>({
      path: "/users/me",
      method: "PATCH",
      body: forward,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toErrorResponse(error);
  }
}

const SURFACE_KEYS = ["light_bg", "light_card", "dark_bg", "dark_card"] as const;

function parseSurfaceColors(value: unknown): Record<string, string | null> | null {
  if (value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw badRequest("`surface_colors` must be an object or null.");
  }
  const out: Record<string, string | null> = {};
  for (const [key, color] of Object.entries(value as Record<string, unknown>)) {
    if (!(SURFACE_KEYS as readonly string[]).includes(key)) {
      throw badRequest(`Unknown surface color \`${key}\`.`);
    }
    if (color !== null && !(typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color))) {
      throw badRequest(`\`${key}\` must be a #rrggbb hex color or null.`);
    }
    out[key] = color as string | null;
  }
  return out;
}
