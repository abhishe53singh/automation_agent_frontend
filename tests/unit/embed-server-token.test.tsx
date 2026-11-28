// Vitest globals (no `import from "vitest"`). Server-issued start tokens:
// snippets, the iframe chat's token handling, and the public BFF route.
import * as React from "react";
import { render, screen, waitFor } from "@testing-library/react";

import { EmbedChat } from "@/app/embed/[publicKey]/_components/EmbedChat";
import { readFileSync } from "node:fs";
import path from "node:path";

import { buildEmbedSnippets, buildServerSnippets, startTokenUrl } from "@/modules/embed/snippets";

vi.mock("@/server/upstream", () => ({
  callUpstream: vi.fn(async () => ({ data: { token: "est_abcdefghijklmnop" }, status: 201 })),
}));

import { callUpstream } from "@/server/upstream";
import { POST as startTokensRoute } from "@/app/api/public/embed/[publicKey]/start-tokens/route";

const KEY = "wk_testkey123";
const TOKEN = "est_abcdefghijklmnopqrstuv";

describe("snippets in server-token mode", () => {
  it("adds the token endpoint to the script (tokens come only from it, on click)", () => {
    const secure = buildEmbedSnippets({ appOrigin: "https://app.test/", publicKey: KEY, requireToken: true });
    expect(secure.script).toContain('data-token-url="/chat-token"');
    expect(secure.script).not.toContain("data-token=");

    const open = buildEmbedSnippets({ appOrigin: "https://app.test", publicKey: KEY });
    expect(open.script).not.toContain("data-token");
    expect(open.iframe).not.toContain("start_token");
  });

  it("server examples call the start-token endpoint with the secret from the environment", () => {
    const url = startTokenUrl("https://app.test/", KEY);
    expect(url).toBe(`https://app.test/api/public/embed/${KEY}/start-tokens`);
    const server = buildServerSnippets({ appOrigin: "https://app.test", publicKey: KEY });
    for (const code of Object.values(server)) {
      expect(code).toContain(url);
      expect(code).toContain("WIDGET_SECRET");
      expect(code).not.toMatch(/ws_[A-Za-z0-9]{8,}/); // never a real secret inline
    }
    expect(server.curl).toContain(' \\\n  -H "Authorization: Bearer $WIDGET_SECRET"');
    expect(server.node).toContain("Bearer ${process.env.WIDGET_SECRET}");
  });
});

describe("EmbedChat with a token-protected widget", () => {
  function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }

  function mockFetch(conversationStatus = 201) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `init` is read from mock.calls
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/config")) {
        return json({ title: "Acme", welcome_message: "Hi", accent_color: "#0f766e", allowed_origins: [], requires_token: true });
      }
      if (url.endsWith("/conversations")) {
        return conversationStatus === 201
          ? json({ conversation_id: "c1", token: "tok", expires_at: "2026-11-29T00:00:00Z", welcome_message: "Welcome!" }, 201)
          : json({ error: { message: "A valid start token is required" } }, conversationStatus);
      }
      return json({});
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("uses a token from the URL fragment (Preview / inline iframe) once and clears it", async () => {
    window.history.replaceState(null, "", `/embed/${KEY}#start_token=${TOKEN}`);
    const fetchMock = mockFetch();
    render(<EmbedChat publicKey={KEY} />);
    expect(await screen.findByText("Welcome!")).toBeInTheDocument();
    const start = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/conversations"));
    expect(JSON.parse(String(start?.[1]?.body))).toMatchObject({ start_token: TOKEN });
    expect(window.location.hash).toBe("");
  });

  it("shows the verification screen when no token is available", async () => {
    const fetchMock = mockFetch();
    render(<EmbedChat publicKey={KEY} />);
    expect(await screen.findByText("Chat could not be verified")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/conversations"))).toBe(false);
  });

  it("treats a rejected (spent/expired) token as needing verification", async () => {
    window.history.replaceState(null, "", `/embed/${KEY}#start_token=${TOKEN}`);
    mockFetch(401);
    render(<EmbedChat publicKey={KEY} />);
    expect(await screen.findByText("Chat could not be verified")).toBeInTheDocument();
  });
});

describe("public start-token BFF route", () => {
  const call = (auth?: string, key = KEY) =>
    startTokensRoute(
      new Request(`https://app.test/api/public/embed/${key}/start-tokens`, {
        method: "POST",
        headers: auth ? { authorization: auth } : {},
      }),
      { params: Promise.resolve({ publicKey: key }) },
    );

  beforeEach(() => vi.mocked(callUpstream).mockClear());

  it("forwards a well-formed secret anonymously", async () => {
    const res = await call("Bearer ws_abcdefghijklmnopqrstuvwxyz");
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const req = vi.mocked(callUpstream).mock.calls[0]?.[0];
    expect(req).toMatchObject({
      path: `/public/embed/${KEY}/start-tokens`,
      method: "POST",
      anonymous: true,
      headers: { Authorization: "Bearer ws_abcdefghijklmnopqrstuvwxyz" },
    });
  });

  it("rejects a missing or malformed secret without calling upstream", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer est_not_a_secret")).status).toBe(401);
    expect((await call("Bearer ws_abcdefghijklmnop", "bad key!")).status).toBe(400);
    expect(callUpstream).not.toHaveBeenCalled();
  });
});


describe("embed.js loader", () => {
  const source = readFileSync(path.join(process.cwd(), "public", "embed.js"), "utf8");

  function load(attrs: Record<string, string>) {
    const script = document.createElement("script");
    script.src = "https://app.test/embed.js";
    for (const [k, v] of Object.entries(attrs)) script.setAttribute(k, v);
    document.body.appendChild(script);
    Object.defineProperty(document, "currentScript", { value: script, configurable: true });
    // Run the real loader file in this document.
    new Function(source)();
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
    delete (window as { __agentWidgetLoaded?: boolean }).__agentWidgetLoaded;
    Object.defineProperty(document, "currentScript", { value: null, configurable: true });
  });

  it("shows only the bubble + tooltip until clicked; the token is fetched after the click", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/config")) {
        return new Response(JSON.stringify({ title: "Acme Support", accent_color: "#0f766e" }), { status: 200 });
      }
      return new Response(JSON.stringify({ token: TOKEN }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    load({ "data-widget": KEY, "data-token-url": "/chat-token" });

    const button = document.querySelector<HTMLButtonElement>(".aw-btn");
    const tip = document.querySelector<HTMLElement>(".aw-tip");
    expect(button).not.toBeNull();
    expect(tip?.getAttribute("role")).toBe("tooltip");
    expect(button?.getAttribute("aria-describedby")).toBe(tip?.id);
    // Bottom-right by default.
    expect(document.querySelector("style")?.textContent).toContain(".aw-btn{position:fixed;bottom:20px;right:20px");

    // Title + accent from the public config; nothing else requested yet.
    await waitFor(() => expect(tip?.textContent).toContain("Acme Support"));
    expect(fetchMock.mock.calls.map(([u]) => String(u))).toEqual([
      `https://app.test/api/public/embed/${KEY}/config`,
    ]);
    expect(document.querySelector("iframe")).toBeNull();

    // Click: the chat window appears (it then asks the page for a token).
    button?.click();
    const frame = document.querySelector("iframe");
    expect(frame?.src).toContain(`/embed/${KEY}`);
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/chat-token"))).toBe(false);
  });

  it("removes the bubble for an unknown or switched-off widget", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    load({ "data-widget": KEY });
    await waitFor(() => expect(document.querySelector("[data-agent-widget]")).toBeNull());
  });
});
