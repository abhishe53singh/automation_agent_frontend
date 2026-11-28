import { z } from "zod";

import { TIMEOUTS, apiJson, parseWith } from "@/shared/lib/api";

/**
 * Admin dashboard API (admins only; everyone else gets error.forbidden).
 * Costs arrive as decimal strings and are coerced to numbers.
 */

export type AdminRange = "today" | "7d" | "30d";
export type AdminUserSort = "tokens" | "cost" | "chats" | "last_active" | "username";

const decimal = z
  .union([z.number(), z.string()])
  .transform((value) => (typeof value === "number" ? value : Number(value)))
  .refine((value) => Number.isFinite(value), { message: "Expected a decimal value" });

export const modelUsageSchema = z.object({
  model_id: z.string().uuid().nullable(),
  model: z.string(),
  provider: z.string().nullable(),
  input_tokens: z.number(),
  output_tokens: z.number(),
  total_tokens: z.number(),
  cost: decimal,
  calls: z.number(),
});
export type ModelUsage = z.infer<typeof modelUsageSchema>;

export const overviewSchema = z.object({
  range: z.enum(["today", "7d", "30d"]),
  start: z.string(),
  end: z.string(),
  total_users: z.number(),
  active_users_7d: z.number(),
  active_users_in_range: z.number(),
  chats_started: z.number(),
  total_tokens: z.number(),
  total_cost: decimal,
  models: z.array(modelUsageSchema),
});
export type AdminOverview = z.infer<typeof overviewSchema>;

export const adminUserSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string(),
  role: z.enum(["USER", "ADMIN"]),
  is_admin: z.boolean(),
  is_active: z.boolean(),
  model_source: z.string(),
  tokens: z.number(),
  cost: decimal,
  chats_started: z.number(),
  last_active_at: z.string().nullable(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

const userPageSchema = z.object({
  range: z.enum(["today", "7d", "30d"]),
  start: z.string(),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
  items: z.array(adminUserSchema),
});
export type AdminUserPage = z.infer<typeof userPageSchema>;

export interface AdminUserQuery {
  range: AdminRange;
  search?: string;
  role?: "USER" | "ADMIN";
  sort: AdminUserSort;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
}

/** The viewer's time zone, so "Today" starts at their local midnight. */
function timeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export const adminKeys = {
  all: ["admin"] as const,
  overview: (range: AdminRange) => ["admin", "overview", range] as const,
  users: (query: AdminUserQuery) => ["admin", "users", query] as const,
};

export function getOverview(range: AdminRange, signal?: AbortSignal): Promise<AdminOverview> {
  return apiJson(
    "/api/admin/overview",
    { signal, query: { range, tz: timeZone() } },
    (value) => parseWith(overviewSchema, value, "GET /api/admin/overview"),
  );
}

export function listAdminUsers(query: AdminUserQuery, signal?: AbortSignal): Promise<AdminUserPage> {
  return apiJson(
    "/api/admin/users",
    {
      signal,
      query: {
        range: query.range,
        search: query.search?.trim() || undefined,
        role: query.role,
        sort: query.sort,
        order: query.order,
        page: query.page,
        page_size: query.pageSize,
        tz: timeZone(),
      },
    },
    (value) => parseWith(userPageSchema, value, "GET /api/admin/users"),
  );
}

export function setUserRole(userId: string, role: "USER" | "ADMIN"): Promise<AdminUser> {
  return apiJson(
    `/api/admin/users/${encodeURIComponent(userId)}/role`,
    { method: "PATCH", body: { role }, timeoutMs: TIMEOUTS.mutation },
    (value) => parseWith(adminUserSchema, value, "PATCH /api/admin/users/{id}/role"),
  );
}
