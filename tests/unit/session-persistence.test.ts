// Vitest globals (no `import from "vitest"`). Covers persistent login:
// BFF refresh outcomes (server/upstream.ts) and the browser's logout-on-401.

const jar = new Map<string, string>();
const setCalls: { name: string; value: string; maxAge?: number }[] = [];

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string, opts: { maxAge?: number }) => {
      setCalls.push({ name, value, maxAge: opts?.maxAge });
      if (opts?.maxAge === 0) jar.delete(name);
      else jar.set(name, value);
    },
  }),
}));

vi.mock("@/config/env", () => ({
  getServerEnv: () => ({ API_BASE_URL: "http://backend.test", API_DEBUG: false }),
}));

import { callUpstream } from "@/server/upstream";
import { shouldEndSession } from "@/shared/lib/api/session-lost";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;
let rtCounter = 0;

beforeEach(() => {
  jar.clear();
  setCalls.length = 0;
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  rtCounter += 1;
});

afterEach(() => vi.unstubAllGlobals());

describe("BFF refresh", () => {
  it("renews a lapsed access cookie from the refresh cookie", async () => {
    jar.set("rt", `rt-old-${rtCounter}`);
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/refresh")) return json(200, { access_token: "at-new", refresh_token: "rt-new" });
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer at-new");
      return json(200, { ok: true });
    });
    await expect(callUpstream({ path: "/projects" })).resolves.toMatchObject({ data: { ok: true } });
    expect(jar.get("at")).toBe("at-new");
    expect(jar.get("rt")).toBe("rt-new");
  });

  it("keeps the session when the backend is down (restart)", async () => {
    jar.set("rt", `rt-keep-${rtCounter}`);
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(callUpstream({ path: "/projects" })).rejects.toMatchObject({ code: "upstream", status: 503 });
    expect(jar.get("rt")).toBe(`rt-keep-${rtCounter}`);
    expect(setCalls.filter((c) => c.maxAge === 0)).toEqual([]);
  });

  it("ends the session when the refresh token is rejected", async () => {
    jar.set("rt", `rt-bad-${rtCounter}`);
    fetchMock.mockResolvedValue(json(401, { detail: "Invalid or expired refresh token" }));
    await expect(callUpstream({ path: "/projects" })).rejects.toMatchObject({ code: "unauthorized", status: 401 });
    expect(jar.has("rt")).toBe(false);
    expect(jar.has("at")).toBe(false);
  });

  it("ends the session when there is no refresh cookie at all", async () => {
    await expect(callUpstream({ path: "/projects" })).rejects.toMatchObject({ code: "unauthorized" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shares one rotation between concurrent requests and gives each its cookies", async () => {
    const rt = `rt-shared-${rtCounter}`;
    jar.set("rt", rt);
    let refreshes = 0;
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/auth/refresh")) {
        refreshes += 1;
        await new Promise((r) => setTimeout(r, 5));
        return json(200, { access_token: "at-2", refresh_token: "rt-2" });
      }
      return json(200, { ok: true });
    });
    const results = await Promise.all([callUpstream({ path: "/a" }), callUpstream({ path: "/b" })]);
    expect(results.every((r) => (r.data as { ok: boolean }).ok)).toBe(true);
    expect(refreshes).toBe(1);
    // Both requests wrote the new pair (each response must carry it).
    expect(setCalls.filter((c) => c.name === "rt" && c.value === "rt-2")).toHaveLength(2);

    // A late request still carrying the old token reuses the result instead of being rejected.
    jar.delete("at");
    jar.set("rt", rt);
    await expect(callUpstream({ path: "/c" })).resolves.toBeTruthy();
    expect(refreshes).toBe(1);
  });

  it("logs out when a freshly issued token is still refused", async () => {
    jar.set("at", "at-stale");
    jar.set("rt", `rt-x-${rtCounter}`);
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith("/auth/refresh")
        ? json(200, { access_token: "at-3", refresh_token: "rt-3" })
        : json(401, { detail: "Could not validate credentials" }),
    );
    await expect(callUpstream({ path: "/projects" })).rejects.toMatchObject({ code: "unauthorized" });
    expect(jar.has("rt")).toBe(false);
  });
});

describe("browser logout on 401", () => {
  it("ends the session for app API calls on app pages", () => {
    expect(shouldEndSession("/api/projects", "/dashboard")).toBe(true);
    expect(shouldEndSession("/api/session", "/tools/instagram/inbox")).toBe(true);
  });

  it("never for wrong credentials or public pages", () => {
    expect(shouldEndSession("/api/auth/login", "/login")).toBe(false);
    expect(shouldEndSession("/api/auth/login", "/dashboard")).toBe(false);
    expect(shouldEndSession("/api/session", "/login")).toBe(false);
    expect(shouldEndSession("/api/public/embed/x", "/embed/x")).toBe(false);
    expect(shouldEndSession("/api/projects", "/captcha/app")).toBe(false);
  });
});
