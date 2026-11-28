import { z } from "zod";

/** Roles: "owner" (workspace owner) or a member assignment role. */
export const ROLES = ["owner", "manager", "agent", "viewer"] as const;
export type Role = (typeof ROLES)[number];
export type MemberRole = Exclude<Role, "owner">;

/** Capability strings — must match backend app/whatsapp/permissions.py. */
export const CAP = {
  manageAccounts: "manage_accounts",
  manageNumbers: "manage_numbers",
  manageBusinesses: "manage_businesses",
  manageMembers: "manage_members",
  manageData: "manage_data",
  viewConversations: "view_conversations",
  reply: "reply",
  sendTemplates: "send_templates",
  editContactTags: "edit_contact_tags",
  editContacts: "edit_contacts",
  toggleAi: "toggle_ai",
  editBusinessSettings: "edit_business_settings",
  editNumberOverrides: "edit_number_overrides",
  viewAnalytics: "view_analytics",
} as const;
export type Capability = (typeof CAP)[keyof typeof CAP];

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export type BusinessHours = Partial<Record<Day, [string, string][]>>;

export const businessSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  industry: z.string().nullable(),
  timezone: z.string(),
  languages: z.array(z.string()),
  business_hours: z.record(z.string(), z.array(z.tuple([z.string(), z.string()]))).nullable(),
  holidays: z.array(z.record(z.string(), z.unknown())).nullable(),
  facts: z.record(z.string(), z.unknown()).nullable(),
  ai_enabled: z.boolean(),
  status: z.enum(["setup", "active", "paused", "archived"]),
  created_at: z.string(),
  updated_at: z.string(),
  my_role: z.string(),
  my_number_scope: z.string(),
  my_capabilities: z.array(z.string()),
  number_count: z.number(),
  member_count: z.number(),
});
export type Business = z.infer<typeof businessSchema>;

export interface BusinessInput {
  name?: string;
  industry?: string | null;
  timezone?: string;
  languages?: string[];
  business_hours?: BusinessHours | null;
  ai_enabled?: boolean;
  status?: Business["status"];
}

export const assignmentSchema = z.object({
  id: z.string().uuid(),
  business_id: z.string().uuid(),
  business_name: z.string(),
  role: z.enum(["manager", "agent", "viewer"]),
  number_scope: z.enum(["all", "selected"]),
  number_ids: z.array(z.string().uuid()),
  created_at: z.string(),
});
export type Assignment = z.infer<typeof assignmentSchema>;

export const memberSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  status: z.enum(["invited", "active", "disabled"]),
  has_login: z.boolean(),
  availability: z.string(),
  last_active_at: z.string().nullable(),
  created_at: z.string(),
  assignments: z.array(assignmentSchema),
});
export type Member = z.infer<typeof memberSchema>;

export interface AssignMemberInput {
  email: string;
  business_ids: string[];
  role: MemberRole;
  number_scope?: "all" | "selected";
  number_ids?: string[];
}

export const teamMemberSchema = z.object({
  member_id: z.string().uuid().nullable(),
  email: z.string(),
  role: z.string(),
  number_scope: z.string(),
  number_ids: z.array(z.string().uuid()),
  status: z.string(),
  availability: z.string(),
});
export type TeamMember = z.infer<typeof teamMemberSchema>;

export const workspaceSchema = z.object({
  tenant_id: z.string().uuid(),
  owner_email: z.string().nullable(),
  owner_name: z.string().nullable(),
  is_owner: z.boolean(),
  business_count: z.number(),
});
export type Workspace = z.infer<typeof workspaceSchema>;

export const myChatSchema = z.object({
  business_id: z.string().uuid(),
  business_name: z.string(),
  status: z.string(),
  ai_enabled: z.boolean(),
  role: z.string(),
  number_scope: z.string(),
  number_ids: z.array(z.string().uuid()),
  capabilities: z.array(z.string()),
});

export const meChatsSchema = z.object({
  tenant_id: z.string().uuid(),
  is_owner: z.boolean(),
  workspace_capabilities: z.array(z.string()),
  chats: z.array(myChatSchema),
});
export type MeChats = z.infer<typeof meChatsSchema>;
