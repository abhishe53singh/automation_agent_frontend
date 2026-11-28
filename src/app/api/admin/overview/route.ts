import { NextResponse } from "next/server";

import { adminErrorResponse } from "@/server/admin-response";
import { badRequest } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

const RANGES = new Set(["today", "7d", "30d"]);

/** GET /api/admin/overview?range=today|7d|30d&tz=<IANA> — admins only (upstream 403 otherwise). */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const params = new URL(request.url).searchParams;
    const range = params.get("range") ?? "7d";
    if (!RANGES.has(range)) throw badRequest("Invalid range.");
    const tz = params.get("tz");
    const { data } = await callUpstream<unknown>({
      path: "/admin/overview",
      query: { range, tz: tz && /^[A-Za-z_+\-/0-9]{1,64}$/.test(tz) ? tz : undefined },
    });
    return NextResponse.json(data);
  } catch (error) {
    return adminErrorResponse(request, error);
  }
}
