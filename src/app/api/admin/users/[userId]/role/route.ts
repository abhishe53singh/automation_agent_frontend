import { NextResponse } from "next/server";

import { adminErrorResponse } from "@/server/admin-response";
import { badRequest } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/** PATCH /api/admin/users/{userId}/role — set USER / ADMIN (admins only). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
): Promise<NextResponse> {
  try {
    const { userId } = await params;
    if (!userId) throw badRequest("A user id is required.");
    const body = ((await request.json()) ?? {}) as Record<string, unknown>;
    if (body.role !== "USER" && body.role !== "ADMIN") {
      throw badRequest("`role` must be USER or ADMIN.");
    }
    const { data } = await callUpstream<unknown>({
      path: `/admin/users/${encodeURIComponent(userId)}/role`,
      method: "PATCH",
      body: { role: body.role },
    });
    return NextResponse.json(data);
  } catch (error) {
    return adminErrorResponse(request, error);
  }
}
