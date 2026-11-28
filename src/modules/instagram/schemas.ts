import { z } from "zod";

/** Mirrors backend app/instagram/schemas/account.py. */

export const personalAppSchema = z.object({
  app_id: z.string(),
  app_name: z.string().nullable(),
  secret_fingerprint: z.string().nullable(),
  login_config_id: z.string().nullable(),
  last_verified_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  accounts_using: z.number(),
});
export type PersonalApp = z.infer<typeof personalAppSchema>;

/** Which Meta app this person's logins run through (their own, or the platform's). */
export const setupStatusSchema = z.object({
  active_source: z.enum(["personal", "platform", "none"]),
  platform_available: z.boolean(),
  personal_app: personalAppSchema.nullable(),
  redirect_uri: z.string(),
  graph_version: z.string(),
  required_scopes: z.array(z.string()),
  /** Phase 3; optional so older backends still parse. */
  webhook: z
    .object({
      callback_url: z.string().nullable(),
      verify_token: z.string().nullable(),
      public_base_configured: z.boolean(),
    })
    .optional(),
});
export type SetupStatus = z.infer<typeof setupStatusSchema>;

export interface MetaAppInput {
  app_id: string;
  /** Omit to keep the saved secret (same App ID only). */
  app_secret?: string;
  login_config_id?: string | null;
}

export const ACCOUNT_STATUSES = ["connected", "needs_reconnect", "disconnected"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const accountSchema = z.object({
  id: z.string().uuid(),
  page_id: z.string(),
  page_name: z.string(),
  meta_app_id: z.string().nullable(),
  ig_user_id: z.string(),
  username: z.string(),
  name: z.string().nullable(),
  profile_picture_url: z.string().nullable(),
  followers_count: z.number().nullable(),
  media_count: z.number().nullable(),
  status: z.enum(ACCOUNT_STATUSES),
  webhook_subscribed: z.boolean(),
  scopes: z.array(z.string()),
  missing_scopes: z.array(z.string()),
  page_tasks: z.array(z.string()),
  token_expires_at: z.string().nullable(),
  data_access_expires_at: z.string().nullable(),
  last_checked_at: z.string().nullable(),
  last_error: z.string().nullable(),
  connected_at: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Account = z.infer<typeof accountSchema>;

export const pendingPageSchema = z.object({
  page_id: z.string(),
  page_name: z.string(),
  tasks: z.array(z.string()),
  has_instagram: z.boolean(),
  ig_user_id: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  profile_picture_url: z.string().nullable().optional(),
  followers_count: z.number().nullable().optional(),
  state: z.enum(["new", "yours", "other_user", "no_instagram"]),
  can_connect: z.boolean(),
  reason: z.string().nullable().optional(),
});
export type PendingPage = z.infer<typeof pendingPageSchema>;

export const pendingConnectSchema = z.object({
  pending_id: z.string().uuid(),
  expires_at: z.string(),
  pages: z.array(pendingPageSchema),
  granted_scopes: z.array(z.string()),
  missing_scopes: z.array(z.string()),
});
export type PendingConnect = z.infer<typeof pendingConnectSchema>;

export const authorizeSchema = z.object({ authorization_url: z.string().url() });

export interface OAuthCallbackInput {
  code?: string | null;
  state: string;
  error?: string | null;
  error_description?: string | null;
}

/* ---- DM inbox (Phase 3) ---- */

export const CONVERSATION_MODES = ["ai", "human", "resolved"] as const;
export type ConversationMode = (typeof CONVERSATION_MODES)[number];

export const contactSchema = z.object({
  id: z.string(),
  igsid: z.string(),
  username: z.string().nullable(),
  name: z.string().nullable(),
  profile_pic_url: z.string().nullable(),
});
export type Contact = z.infer<typeof contactSchema>;

/* ---- Contact notes ---- */

export const NOTE_MAX = 2000;
export const NOTE_CATEGORY_MAX = 40;

export const noteCategorySchema = z.object({ id: z.string(), name: z.string() });
export type NoteCategory = z.infer<typeof noteCategorySchema>;

export const contactNoteSchema = z.object({
  id: z.string(),
  contact_id: z.string(),
  body: z.string(),
  category: noteCategorySchema.nullable(),
  created_at: z.string(),
  edited_at: z.string().nullable(),
});
export type ContactNote = z.infer<typeof contactNoteSchema>;

export interface ContactNoteInput {
  body: string;
  category_id: string | null;
}

export const conversationSchema = z.object({
  id: z.string(),
  account_id: z.string(),
  account_username: z.string(),
  contact: contactSchema,
  mode: z.enum(CONVERSATION_MODES),
  handoff_reason: z.string().nullable(),
  last_message_at: z.string().nullable(),
  last_message_preview: z.string().nullable(),
  last_customer_message_at: z.string().nullable(),
  unread_count: z.number(),
  window_open: z.boolean(),
  window_closes_at: z.string().nullable(),
  ai_paused_until: z.string().nullable(),
});
export type Conversation = z.infer<typeof conversationSchema>;

export const conversationPageSchema = z.object({
  items: z.array(conversationSchema),
  next_cursor: z.string().nullable(),
});
export type ConversationPage = z.infer<typeof conversationPageSchema>;

export const messageSchema = z.object({
  id: z.string(),
  direction: z.enum(["in", "out"]),
  sender: z.enum(["customer", "ai", "human", "instagram_app"]),
  text: z.string().nullable(),
  attachments: z.array(z.object({ type: z.string(), url: z.string().nullable() })),
  status: z.string(),
  error: z.string().nullable(),
  created_at: z.string(),
  sent_at: z.string().nullable(),
  mid: z.string().nullable(),
});
export type Message = z.infer<typeof messageSchema>;

export const messagePageSchema = z.object({
  items: z.array(messageSchema),
  has_more: z.boolean(),
});
export type MessagePage = z.infer<typeof messagePageSchema>;

export interface ConversationFilters {
  account_id?: string;
  mode?: ConversationMode;
  q?: string;
}
