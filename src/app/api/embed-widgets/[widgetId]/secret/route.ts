import { NextResponse } from "next/server";

import { requireId } from "@/app/api/embed-widgets/_lib/guards";
import { toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/** Generate (or replace) the widget secret. Returned once; the old secret stops working. */

interface Context {
  params: Promise<{ widgetId: string }>;
}

export async function POST(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const { widgetId } = await context.params;
    const { data } = await callUpstream<unknown>({
      path: `/embed-widgets/${encodeURIComponent(requireId(widgetId, "widget id"))}/secret`,
      method: "POST",
      timeoutMs: 15_000,
    });
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
