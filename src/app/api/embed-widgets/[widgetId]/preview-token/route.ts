import { NextResponse } from "next/server";

import { requireId } from "@/app/api/embed-widgets/_lib/guards";
import { toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/** A single-use start token for the owner's in-app Preview. */

interface Context {
  params: Promise<{ widgetId: string }>;
}

export async function POST(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const { widgetId } = await context.params;
    const { data } = await callUpstream<unknown>({
      path: `/embed-widgets/${encodeURIComponent(requireId(widgetId, "widget id"))}/preview-token`,
      method: "POST",
      timeoutMs: 15_000,
    });
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
