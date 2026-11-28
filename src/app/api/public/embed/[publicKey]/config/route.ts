import { NextResponse } from "next/server";

import { badRequest, toErrorResponse } from "@/server/errors";
import { forwardedClientHeaders } from "@/server/public-embed";
import { callUpstream } from "@/server/upstream";
import { isValidPublicKey } from "@/shared/lib/embed-widget";

/**
 * Public widget config (anonymous). 404 for an unknown or inactive widget.
 *
 * Readable cross-site (CORS `*`, no credentials): `public/embed.js` runs on the
 * customer's page and reads the title for the bubble's tooltip before any chat
 * is opened. It only exposes display settings, never anything secret.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "86400",
} as const;

export function OPTIONS(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ publicKey: string }> },
): Promise<NextResponse> {
  try {
    const { publicKey } = await params;
    if (!isValidPublicKey(publicKey)) throw badRequest("Invalid widget key.");

    const { data } = await callUpstream<unknown>({
      path: `/public/embed/${encodeURIComponent(publicKey)}/config`,
      anonymous: true,
      headers: forwardedClientHeaders(request),
    });
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store", ...CORS_HEADERS } });
  } catch (error) {
    const response = toErrorResponse(error);
    for (const [name, value] of Object.entries(CORS_HEADERS)) response.headers.set(name, value);
    return response;
  }
}
