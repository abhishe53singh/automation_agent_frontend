import { NextResponse } from "next/server";

import { adminErrorResponse } from "@/server/admin-response";
import { badRequest } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

const RANGES = new Set(["today", "7d", "30d"]);
const SORTS = new Set(["tokens", "cost", "chats", "last_active", "username"]);

/** GET /api/admin/users — every user with their usage in the range (admins only). */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const params = new URL(request.url).searchParams;
    const range = params.get("range") ?? "7d";
    const sort = params.get("sort") ?? "tokens";
    const order = params.get("order") ?? "desc";
    const role = params.get("role");
    const page = params.get("page") ?? "1";
    const pageSize = params.get("page_size") ?? "25";
    const tz = params.get("tz");
    if (!RANGES.has(range) || !SORTS.has(sort) || !["asc", "desc"].includes(order)) {
      throw badRequest("Invalid filter.");
    }
    if (!/^\d{1,6}$/.test(page) || !/^\d{1,3}$/.test(pageSize)) throw badRequest("Invalid page.");
    if (role && role !== "USER" && role !== "ADMIN") throw badRequest("Invalid role.");

    const { data } = await callUpstream<unknown>({
      path: "/admin/users",
      query: {
        range,
        sort,
        order,
        page,
        page_size: pageSize,
        role: role || undefined,
        search: params.get("search")?.slice(0, 200) || undefined,
        tz: tz && /^[A-Za-z_+\-/0-9]{1,64}$/.test(tz) ? tz : undefined,
      },
    });
    return NextResponse.json(data);
  } catch (error) {
    return adminErrorResponse(request, error);
  }
}
