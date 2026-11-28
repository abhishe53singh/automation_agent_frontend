/**
 * Pure helpers for the website widget UI: origin validation and the embed
 * snippets the owner pastes onto their site. Kept free of React so they are
 * trivially unit-testable.
 */

/** `https://host[:port]` — no path, query, fragment or credentials. */
const ORIGIN_RE =
  /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*(?::(\d{1,5}))?$/;

/** Plain http is allowed only for local testing (localhost / 127.0.0.1). */
const LOCAL_HTTP_RE = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/;

export type OriginCheck = { ok: true; origin: string } | { ok: false; error: string };

/**
 * Validate and normalise an allowed-website entry. Trailing slashes are
 * dropped and the host is lower-cased so `https://Shop.example.com/` and
 * `https://shop.example.com` are the same origin.
 */
export function normalizeOrigin(input: string): OriginCheck {
  const value = input.trim().replace(/\/+$/, "").toLowerCase();
  if (!value) return { ok: false, error: "Enter a website address." };
  const local = LOCAL_HTTP_RE.exec(value);
  if (local) {
    const n = local[1] === undefined ? 80 : Number(local[1]);
    if (n < 1 || n > 65535) return { ok: false, error: "Port must be between 1 and 65535." };
    return { ok: true, origin: value.replace(/:80$/, "") };
  }
  if (!value.startsWith("https://")) {
    return {
      ok: false,
      error:
        "Use https:// followed by the host, e.g. https://shop.example.com (http:// is allowed only for localhost testing)",
    };
  }
  const match = ORIGIN_RE.exec(value);
  if (!match) {
    return {
      ok: false,
      error: "Only the site address is allowed: https://host or https://host:port (no paths).",
    };
  }
  const port = match[1];
  if (port !== undefined) {
    const n = Number(port);
    if (n < 1 || n > 65535) return { ok: false, error: "Port must be between 1 and 65535." };
    if (n === 443) return { ok: true, origin: value.replace(/:443$/, "") };
  }
  return { ok: true, origin: value };
}

export function isValidOrigin(input: string): boolean {
  return normalizeOrigin(input).ok;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export interface EmbedSnippets {
  script: string;
  iframe: string;
  previewUrl: string;
}

/** Path the snippets assume for the site's own token endpoint. */
export const DEFAULT_TOKEN_PATH = "/chat-token";

/** The public endpoint a site's server calls with the widget secret. */
export function startTokenUrl(appOrigin: string, publicKey: string): string {
  return `${appOrigin.replace(/\/+$/, "")}/api/public/embed/${encodeURIComponent(publicKey)}/start-tokens`;
}

/**
 * Build both embed snippets for a widget. `appOrigin` is `window.location.origin`.
 * With `requireToken` the script asks the site's own token endpoint for a start
 * token when the visitor clicks the bubble. (The inline iframe isn't offered in
 * that mode: it would need a token at page load.)
 */
export function buildEmbedSnippets({
  appOrigin,
  publicKey,
  title,
  requireToken = false,
}: {
  appOrigin: string;
  publicKey: string;
  title?: string | null;
  requireToken?: boolean;
}): EmbedSnippets {
  const origin = appOrigin.replace(/\/+$/, "");
  const key = encodeURIComponent(publicKey);
  const frameTitle = escapeAttr(title?.trim() || "Chat");
  const tokenAttr = requireToken ? ` data-token-url="${DEFAULT_TOKEN_PATH}"` : "";
  return {
    script: `<script src="${origin}/embed.js" data-widget="${escapeAttr(publicKey)}"${tokenAttr} async></script>`,
    iframe: `<iframe src="${origin}/embed/${key}" title="${frameTitle}" style="width:380px;height:600px;border:0;border-radius:12px" allow="clipboard-write"></iframe>`,
    previewUrl: `/embed/${key}`,
  };
}

export interface ServerSnippets {
  node: string;
  php: string;
  python: string;
  curl: string;
}

/**
 * A minimal token endpoint for the site's server, per language. It reads the
 * widget secret from the WIDGET_SECRET environment variable (never the page).
 */
export function buildServerSnippets({
  appOrigin,
  publicKey,
}: {
  appOrigin: string;
  publicKey: string;
}): ServerSnippets {
  const url = startTokenUrl(appOrigin, publicKey);
  return {
    node: `// GET ${DEFAULT_TOKEN_PATH} on your server (Express). Keep WIDGET_SECRET server-side only.
app.get("${DEFAULT_TOKEN_PATH}", async (req, res) => {
  // Add your own checks here (rate limit, signed-in user, ...).
  const r = await fetch("${url}", {
    method: "POST",
    headers: { Authorization: \`Bearer \${process.env.WIDGET_SECRET}\` },
  });
  if (!r.ok) return res.status(502).json({ error: "chat unavailable" });
  const { token } = await r.json();
  res.set("Cache-Control", "no-store").json({ token });
});`,
    php: `<?php // ${DEFAULT_TOKEN_PATH} (e.g. chat-token.php). Keep WIDGET_SECRET server-side only.
$ch = curl_init("${url}");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => ["Authorization: Bearer " . getenv("WIDGET_SECRET")],
]);
$body = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
header("Content-Type: application/json");
header("Cache-Control: no-store");
if ($status !== 201) { http_response_code(502); echo '{"error":"chat unavailable"}'; exit; }
echo json_encode(["token" => json_decode($body, true)["token"]]);`,
    python: `# GET ${DEFAULT_TOKEN_PATH} on your server (Flask). Keep WIDGET_SECRET server-side only.
import os, requests

@app.get("${DEFAULT_TOKEN_PATH}")
def chat_token():
    r = requests.post(
        "${url}",
        headers={"Authorization": f"Bearer {os.environ['WIDGET_SECRET']}"},
        timeout=10,
    )
    if r.status_code != 201:
        return {"error": "chat unavailable"}, 502
    return {"token": r.json()["token"]}, 200, {"Cache-Control": "no-store"}`,
    curl: `curl -X POST "${url}" \\
  -H "Authorization: Bearer $WIDGET_SECRET"
# -> {"token":"est_...","expires_at":"...","expires_in":600}`,
  };
}
