import { NextResponse, type NextRequest } from "next/server";

import { toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";

/**
 * Instagram module passthrough: `/api/instagram/<path>` -> backend `/instagram/<path>`.
 * Only logged-in routes go through here. Meta's webhook and media downloads
 * (later phases) reach the backend directly through the public tunnel.
 */

interface RouteParams {
  params: Promise<{ slug: string[] }>;
}

async function handleProxy(request: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const path = `/instagram/${slug.map(encodeURIComponent).join("/")}`;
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

    const { data, status } = await callUpstream<unknown>({
      path,
      method,
      query,
      body,
      timeoutMs: 45_000,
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
