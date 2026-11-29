import { z } from "zod";

/**
 * Auth module schemas. Response shapes are the upstream ones from
 * `.backend_agent/API.md` minus every token field — the BFF never sends
 * tokens to the browser.
 */

/** Upstream `UserResponse` (id/username/email/is_active). */
export const userSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  is_active: z.boolean(),
  /** "platform" = admin-managed registry; "personal" = the user's own providers/models. */
  model_source: z.enum(["platform", "personal"]).default("platform"),
  /** User type. */
  role: z.enum(["USER", "ADMIN"]).default("USER"),
  /** Custom page/card colors per theme mode (#rrggbb); null/missing = stock colors. */
  surface_colors: z
    .object({
      light_bg: z.string().nullable().optional(),
      light_card: z.string().nullable().optional(),
      dark_bg: z.string().nullable().optional(),
      dark_card: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  /** Effective admin rights: manage platform models, see the admin dashboard. */
  is_admin: z.boolean().default(false),
  /** Profile picture: relative storage location (null = none) + cache-busting version. */
  avatar_path: z.string().nullable().optional(),
  avatar_version: z.number().nullable().optional(),
});
export type User = z.infer<typeof userSchema>;

/** Image URL for the user's profile picture, or undefined to show initials. */
export function avatarUrl(user: Pick<User, "avatar_path" | "avatar_version"> | null | undefined) {
  if (!user?.avatar_path || user.avatar_version == null) return undefined;
  return `/api/users/me/avatar?v=${user.avatar_version}`;
}

/** GET /api/session */
export const sessionSchema = z.object({
  user: userSchema.nullable(),
  expires_at: z.string().nullable(),
});
export type Session = z.infer<typeof sessionSchema>;

/** POST /api/auth/{login,signup,google} */
export const authSessionSchema = z.object({
  user: userSchema.nullable(),
  expires_at: z.string().nullable().optional(),
});
export type AuthSession = z.infer<typeof authSessionSchema>;

/** POST /api/auth/forgot-password — raw reset token passthrough. */
export const forgotPasswordSchema = z.object({
  message: z.string(),
  reset_token: z.string().nullable(),
  expires_at: z.string().nullable(),
});
export type ForgotPasswordResult = z.infer<typeof forgotPasswordSchema>;

/** POST /api/auth/{reset-password,logout} */
export const messageSchema = z.object({ message: z.string() });
export type MessageResult = z.infer<typeof messageSchema>;
