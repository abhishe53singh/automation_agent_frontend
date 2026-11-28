"use client";

import * as React from "react";

const EMAIL_SIDEBAR_KEY = "aa:sidebar:email_marketing_enabled";
const EMAIL_SIDEBAR_EVENT = "aa:sidebar-email-marketing-changed";

function readEmailSidebarEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(EMAIL_SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeEmailSidebar(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === EMAIL_SIDEBAR_KEY) onChange();
  };
  window.addEventListener(EMAIL_SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EMAIL_SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeEmailSidebarEnabled(value: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EMAIL_SIDEBAR_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable
  }
  window.dispatchEvent(new Event(EMAIL_SIDEBAR_EVENT));
}

export function useEmailSidebarEnabled(): [boolean, (val: boolean) => void] {
  const isEnabled = React.useSyncExternalStore(
    subscribeEmailSidebar,
    readEmailSidebarEnabled,
    () => false
  );
  return [isEnabled, writeEmailSidebarEnabled];
}

// --- WhatsApp Business module (same pattern as Email Marketing) ---------------

const WHATSAPP_SIDEBAR_KEY = "aa:sidebar:whatsapp_enabled";
const WHATSAPP_SIDEBAR_EVENT = "aa:sidebar-whatsapp-changed";

function readWhatsAppSidebarEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(WHATSAPP_SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeWhatsAppSidebar(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === WHATSAPP_SIDEBAR_KEY) onChange();
  };
  window.addEventListener(WHATSAPP_SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(WHATSAPP_SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeWhatsAppSidebarEnabled(value: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WHATSAPP_SIDEBAR_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable
  }
  window.dispatchEvent(new Event(WHATSAPP_SIDEBAR_EVENT));
}

export function useWhatsAppSidebarEnabled(): [boolean, (val: boolean) => void] {
  const isEnabled = React.useSyncExternalStore(
    subscribeWhatsAppSidebar,
    readWhatsAppSidebarEnabled,
    () => false
  );
  return [isEnabled, writeWhatsAppSidebarEnabled];
}

// --- Instagram module (same pattern as Email Marketing) -----------------------

const INSTAGRAM_SIDEBAR_KEY = "aa:sidebar:instagram_enabled";
const INSTAGRAM_SIDEBAR_EVENT = "aa:sidebar-instagram-changed";

function readInstagramSidebarEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(INSTAGRAM_SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeInstagramSidebar(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === INSTAGRAM_SIDEBAR_KEY) onChange();
  };
  window.addEventListener(INSTAGRAM_SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(INSTAGRAM_SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeInstagramSidebarEnabled(value: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INSTAGRAM_SIDEBAR_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable
  }
  window.dispatchEvent(new Event(INSTAGRAM_SIDEBAR_EVENT));
}

export function useInstagramSidebarEnabled(): [boolean, (val: boolean) => void] {
  const isEnabled = React.useSyncExternalStore(
    subscribeInstagramSidebar,
    readInstagramSidebarEnabled,
    () => false
  );
  return [isEnabled, writeInstagramSidebarEnabled];
}
