import { NextResponse } from "next/server";

import { badRequest, toErrorResponse } from "@/server/errors";
import { callUpstream } from "@/server/upstream";
import { openUpstreamBinary } from "@/server/upstream-binary";

/**
 * The caller's profile picture.
 *
 *   GET    — the image bytes (404 when none is set), streamed as-is.
 *   PUT    — multipart `file`: set/replace it. The backend stores it as
 *            `avatars/<user_id>_profile.<ext>` and returns the updated user.
 *   DELETE — remove it (initials are shown again); returns the updated user.
 */

/** Matches the backend's AVATAR_MAX_BYTES default; the backend re-checks. */
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function GET(): Promise<Response> {
  try {
    const upstream = await openUpstreamBinary({ path: "/users/me/avatar" });
    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") ?? "application/octet-stream");
    const length = upstream.headers.get("content-length");
    if (length) headers.set("Content-Length", length);
    // User-uploaded bytes served same-origin: never sniffed, never scripted.
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Content-Security-Policy", "sandbox; default-src 'none'");
    // The URL carries ?v=<version>, so a new upload is a new URL.
    headers.set("Cache-Control", "private, max-age=86400");
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      throw badRequest("Upload the image using multipart form data.");
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") throw badRequest("Choose an image first.");
    if (file.size === 0) throw badRequest("The file is empty.");
    if (file.size > MAX_AVATAR_BYTES) throw badRequest("The image is too large (max 2 MB).");

    const forward = new FormData();
    forward.append("file", file, file.name || "profile");
    const { data } = await callUpstream<unknown>({
      path: "/users/me/avatar",
      method: "PUT",
      body: forward,
      timeoutMs: 30_000,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(): Promise<NextResponse> {
  try {
    // callUpstream treats DELETE bodies as empty; re-read the user afterwards.
    await callUpstream<unknown>({ path: "/users/me/avatar", method: "DELETE" });
    const { data } = await callUpstream<unknown>({ path: "/users/me" });
    return NextResponse.json(data);
  } catch (error) {
    return toErrorResponse(error);
  }
}
