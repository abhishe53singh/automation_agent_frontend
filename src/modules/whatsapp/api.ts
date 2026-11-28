import { z } from "zod";

import { apiJson, apiVoid, parseWith, TIMEOUTS } from "@/shared/lib/api";
import {
  businessSchema,
  meChatsSchema,
  memberSchema,
  teamMemberSchema,
  workspaceSchema,
  type AssignMemberInput,
  type Business,
  type BusinessInput,
  type MeChats,
  type Member,
  type MemberRole,
  type TeamMember,
  type Workspace,
} from "./schemas";
import { workspaceHeaders } from "./workspace";

/** `ws` = workspace (owner tenant id) the call acts in; null/undefined = own. */
type Ws = string | null | undefined;

const BASE = "/api/whatsapp";
const enc = encodeURIComponent;

export const waKeys = {
  all: ["whatsapp"] as const,
  workspaces: () => ["whatsapp", "workspaces"] as const,
  scope: (ws: Ws) => ["whatsapp", ws ?? "own"] as const,
  chats: (ws: Ws) => ["whatsapp", ws ?? "own", "chats"] as const,
  businesses: (ws: Ws) => ["whatsapp", ws ?? "own", "businesses"] as const,
  business: (ws: Ws, id: string) => ["whatsapp", ws ?? "own", "businesses", id] as const,
  team: (ws: Ws, id: string) => ["whatsapp", ws ?? "own", "businesses", id, "team"] as const,
  members: (ws: Ws) => ["whatsapp", ws ?? "own", "members"] as const,
};

export function listWorkspaces(signal?: AbortSignal): Promise<Workspace[]> {
  return apiJson(`${BASE}/me/workspaces`, { signal }, (d) =>
    parseWith(z.array(workspaceSchema), d, "GET /whatsapp/me/workspaces"),
  );
}

export function getMyChats(ws: Ws, signal?: AbortSignal): Promise<MeChats> {
  return apiJson(`${BASE}/me/chats`, { signal, headers: workspaceHeaders(ws) }, (d) =>
    parseWith(meChatsSchema, d, "GET /whatsapp/me/chats"),
  );
}

export function listBusinesses(ws: Ws, signal?: AbortSignal): Promise<Business[]> {
  return apiJson(`${BASE}/businesses`, { signal, headers: workspaceHeaders(ws) }, (d) =>
    parseWith(z.array(businessSchema), d, "GET /whatsapp/businesses"),
  );
}

export function getBusiness(ws: Ws, id: string, signal?: AbortSignal): Promise<Business> {
  return apiJson(`${BASE}/businesses/${enc(id)}`, { signal, headers: workspaceHeaders(ws) }, (d) =>
    parseWith(businessSchema, d, "GET /whatsapp/businesses/:id"),
  );
}

export function createBusiness(ws: Ws, input: BusinessInput): Promise<Business> {
  return apiJson(
    `${BASE}/businesses`,
    { method: "POST", body: input, headers: workspaceHeaders(ws), timeoutMs: TIMEOUTS.mutation },
    (d) => parseWith(businessSchema, d, "POST /whatsapp/businesses"),
  );
}

export function updateBusiness(ws: Ws, id: string, patch: BusinessInput): Promise<Business> {
  return apiJson(
    `${BASE}/businesses/${enc(id)}`,
    { method: "PATCH", body: patch, headers: workspaceHeaders(ws), timeoutMs: TIMEOUTS.mutation },
    (d) => parseWith(businessSchema, d, "PATCH /whatsapp/businesses/:id"),
  );
}

export function deleteBusiness(ws: Ws, id: string): Promise<void> {
  return apiVoid(`${BASE}/businesses/${enc(id)}`, { method: "DELETE", headers: workspaceHeaders(ws) });
}

export function getBusinessTeam(ws: Ws, id: string, signal?: AbortSignal): Promise<TeamMember[]> {
  return apiJson(`${BASE}/businesses/${enc(id)}/team`, { signal, headers: workspaceHeaders(ws) }, (d) =>
    parseWith(z.array(teamMemberSchema), d, "GET /whatsapp/businesses/:id/team"),
  );
}

export function listMembers(ws: Ws, signal?: AbortSignal): Promise<Member[]> {
  return apiJson(`${BASE}/members`, { signal, headers: workspaceHeaders(ws) }, (d) =>
    parseWith(z.array(memberSchema), d, "GET /whatsapp/members"),
  );
}

export function assignMember(ws: Ws, input: AssignMemberInput): Promise<Member> {
  return apiJson(
    `${BASE}/members`,
    { method: "POST", body: input, headers: workspaceHeaders(ws), timeoutMs: TIMEOUTS.mutation },
    (d) => parseWith(memberSchema, d, "POST /whatsapp/members"),
  );
}

export function setMemberStatus(ws: Ws, id: string, status: "active" | "disabled"): Promise<Member> {
  return apiJson(
    `${BASE}/members/${enc(id)}`,
    { method: "PATCH", body: { status }, headers: workspaceHeaders(ws), timeoutMs: TIMEOUTS.mutation },
    (d) => parseWith(memberSchema, d, "PATCH /whatsapp/members/:id"),
  );
}

export function deleteMember(ws: Ws, id: string): Promise<void> {
  return apiVoid(`${BASE}/members/${enc(id)}`, { method: "DELETE", headers: workspaceHeaders(ws) });
}

export function updateAssignment(ws: Ws, id: string, patch: { role?: MemberRole }): Promise<Member> {
  return apiJson(
    `${BASE}/assignments/${enc(id)}`,
    { method: "PATCH", body: patch, headers: workspaceHeaders(ws), timeoutMs: TIMEOUTS.mutation },
    (d) => parseWith(memberSchema, d, "PATCH /whatsapp/assignments/:id"),
  );
}

export function deleteAssignment(ws: Ws, id: string): Promise<void> {
  return apiVoid(`${BASE}/assignments/${enc(id)}`, { method: "DELETE", headers: workspaceHeaders(ws) });
}
