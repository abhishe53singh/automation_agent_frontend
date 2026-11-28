import { NextResponse } from "next/server";

import { badRequest, toErrorResponse, unauthorized } from "@/server/errors";
import { callUpstream } from "@/server/upstream";
import { isValidPublicKey } from "@/shared/lib/embed-widget";

/**
 * POST /api/public/embed/{publicKey}/start-tokens
 *
 * Called by the EMBEDDING SITE'S SERVER (never a browser) with the widget
 * secret: `Authorization: Bearer ws_...`. Answers 201 with
 * `{token, expires_at, expires_in}`: a single-use start token the site puts in
 * its page (`data-token`) or returns from its own token endpoint
 * (`data-token-url`). Wrong/missing secret: 401.
 */

const SECRET_RE = /^Bearer\s+(ws_[A-Za-z0-9_-]{10,200})$/i;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ publicKey: string }> },
): Promise<NextResponse> {
  try {
    const { publicKey } = await params;
    if (!isValidPublicKey(publicKey)) throw badRequest("Invalid widget key.");

    const match = SECRET_RE.exec(request.headers.get("authorization")?.trim() ?? "");
    if (!match) throw unauthorized("Send the widget secret as `Authorization: Bearer ws_...`.");

    const { data, status } = await callUpstream<unknown>({
      path: `/public/embed/${encodeURIComponent(publicKey)}/start-tokens`,
      method: "POST",
      anonymous: true,
      headers: { Authorization: `Bearer ${match[1]}` },
    });
    return NextResponse.json(data, { status: status || 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
