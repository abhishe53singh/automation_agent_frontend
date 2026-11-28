"use client";

import * as React from "react";

/**
 * Which owner's workspace the viewer is acting in (a per-browser convenience;
 * the backend re-checks membership on every request). `null` = own workspace.
 */

const KEY = "aa:whatsapp:workspace";
const EVENT = "aa:whatsapp-workspace-changed";

function read(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setStoredWorkspace(tenantId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (tenantId) window.localStorage.setItem(KEY, tenantId);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: selection lasts for this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useStoredWorkspace(): string | null {
  return React.useSyncExternalStore(subscribe, read, () => null);
}

export function workspaceHeaders(tenantId: string | null | undefined): Record<string, string> {
  return tenantId ? { "X-WA-Workspace": tenantId } : {};
}
