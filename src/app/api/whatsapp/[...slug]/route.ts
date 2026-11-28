import { NextResponse, type NextRequest } from "next/server";

import { toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/**
 * WhatsApp module passthrough: `/api/whatsapp/<path>` -> backend `/whatsapp/<path>`.
 * Forwards `X-WA-Workspace` (which owner's workspace the caller acts in); the
 * backend checks membership, so the header grants nothing by itself.
 */

interface RouteParams {
  params: Promise<{ slug: string[] }>;
}

const WORKSPACE_HEADER = "x-wa-workspace";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function handleProxy(request: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const path = `/whatsapp/${slug.map(encodeURIComponent).join("/")}`;
    const query: Record<string, string> = {};
    request.nextUrl.searchParams.forEach((value, key) => {
      query[key] = value;
    });

    const method = request.method as "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    let body: unknown;
    if (method !== "GET" && method !== "DELETE") {
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        body = await request.json().catch(() => ({}));
      } else if (contentType.includes("multipart/form-data")) {
        body = await request.formData();
      }
    }

    const headers: Record<string, string> = {};
    const workspace = request.headers.get(WORKSPACE_HEADER);
    if (workspace && UUID_RE.test(workspace)) headers["X-WA-Workspace"] = workspace;

    const { data, status } = await callUpstream<unknown>({
      path,
      method,
      query,
      body,
      headers,
      timeoutMs: 30_000,
    });

    if (status === 204 || data === undefined) {
      return new NextResponse(null, { status: 204 });
    }
    return NextResponse.json(data, { status });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
