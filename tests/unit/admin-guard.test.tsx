import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import type { ReactNode } from "react";

const { replace, getMe } = vi.hoisted(() => ({ replace: vi.fn(), getMe: vi.fn() }));


vi.mock("@/modules/users/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/modules/users/api")>()),
  getMe: () => getMe(),
}));

import { AdminGuard } from "@/modules/admin/components/AdminGuard";
import { HttpError } from "@/server/errors";
import { adminErrorResponse } from "@/server/admin-response";
import { ApiError } from "@/shared/lib/api";

const USER = {
  id: "22222222-2222-4222-8222-222222222222",
  username: "u",
  email: "u@e.com",
  is_active: true,
  model_source: "platform" as const,
  role: "USER" as const,
  is_admin: false,
};

function renderGuard(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // A fake App Router: the guard navigates through router.replace.
  const router = {
    replace,
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  };
  return render(
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value="/admin/users">
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}

beforeEach(() => {
  replace.mockReset();
  getMe.mockReset();
});

describe("AdminGuard", () => {
  it("sends a regular USER to the home page without showing admin content", async () => {
    getMe.mockResolvedValue(USER);
    renderGuard(<AdminGuard>secret admin page</AdminGuard>);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(screen.queryByText("secret admin page")).toBeNull();
  });

  it("sends a signed-out visitor to login, coming back here afterwards", async () => {
    getMe.mockRejectedValue(new ApiError("unauthorized", "Not signed in.", 401));
    renderGuard(<AdminGuard>secret admin page</AdminGuard>);
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(`/login?next=${encodeURIComponent("/admin/users")}`),
    );
    expect(screen.queryByText("secret admin page")).toBeNull();
  });

  it("shows the page to an ADMIN", async () => {
    getMe.mockResolvedValue({ ...USER, role: "ADMIN", is_admin: true });
    renderGuard(<AdminGuard>secret admin page</AdminGuard>);
    expect(await screen.findByText("secret admin page")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("adminErrorResponse", () => {
  const nav = (url: string) =>
    new Request(url, { headers: { "sec-fetch-mode": "navigate", accept: "text/html" } });

  it("redirects a browser visit by a non-admin to home", () => {
    const res = adminErrorResponse(nav("http://x/api/admin/users"), new HttpError("forbidden", 403));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://x/");
  });

  it("redirects a signed-out browser visit to login", () => {
    const res = adminErrorResponse(nav("http://x/api/admin/overview"), new HttpError("unauthorized", 401));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://x/login?next=%2Fadmin");
  });

  it("keeps the JSON envelope for app fetches", () => {
    const res = adminErrorResponse(
      new Request("http://x/api/admin/users", { headers: { accept: "application/json" } }),
      new HttpError("forbidden", 403),
    );
    expect(res.status).toBe(403);
  });
});
