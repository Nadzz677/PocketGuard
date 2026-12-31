import { invoke } from "@tauri-apps/api/core";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import {
  fallbackAnalyzeHeaders,
  fallbackAnalyzeLink,
  fallbackAnalyzeMessage,
  type HeaderCheckResult,
  type LinkCheckResult,
  type MessageCheckResult,
} from "./offlineChecks";

export type {
  HeaderCheckItem,
  HeaderCheckResult,
  LinkCheckResult,
  LookalikeFinding,
  MessageCheckResult,
  MessageSignal,
} from "./offlineChecks";

export interface AppSettings {
  online_url_lookup: boolean;
  online_hash_lookup: boolean;
  online_breach_check: boolean;
  clipboard_auto_clear: boolean;
  app_lock: boolean;
  theme: "system" | "light" | "dark";
  onboarding_completed: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  online_url_lookup: false,
  online_hash_lookup: false,
  online_breach_check: false,
  clipboard_auto_clear: false,
  app_lock: false,
  theme: "system",
  onboarding_completed: false,
};

export interface HistoryEntry {
  id: number;
  category: string;
  title: string;
  summary: string;
  verdict: "safe" | "careful" | "suspicious";
  createdAt: string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function loadSettings(): Promise<AppSettings> {
  if (!isTauriRuntime()) {
    return { ...DEFAULT_APP_SETTINGS };
  }
  try {
    const raw = await invoke<Record<string, string>>("get_settings");
    return {
      online_url_lookup: raw.online_url_lookup === "true",
      online_hash_lookup: raw.online_hash_lookup === "true",
      online_breach_check: raw.online_breach_check === "true",
      clipboard_auto_clear: raw.clipboard_auto_clear === "true",
      app_lock: raw.app_lock === "true",
      theme: (raw.theme as AppSettings["theme"]) || "system",
      onboarding_completed: raw.onboarding_completed === "true",
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export async function saveSetting(key: keyof AppSettings, value: string | boolean): Promise<void> {
  if (!isTauriRuntime()) {
    return;
  }
  try {
    await invoke("set_setting", { key, value: String(value) });
  } catch {
    // Fallback silently in non-native environments
  }
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  if (!isTauriRuntime()) {
    return [];
  }
  try {
    return await invoke<HistoryEntry[]>("get_history", { limit: 50 });
  } catch {
    return [];
  }
}

export async function clearAllHistory(): Promise<void> {
  if (!isTauriRuntime()) {
    return;
  }
  try {
    await invoke("clear_history");
  } catch {
    // Fallback silently
  }
}

export async function exitApp(): Promise<void> {
  if (!isTauriRuntime()) {
    window.close();
    return;
  }
  try {
    await invoke("exit_app");
  } catch {
    window.close();
  }
}

export async function checkLinkOffline(
  rawUrl: string,
  options?: { saveToHistory?: boolean; category?: "links" | "qr" }
): Promise<LinkCheckResult> {
  if (!isTauriRuntime()) {
    return fallbackAnalyzeLink(rawUrl);
  }
  return invoke<LinkCheckResult>("check_link", {
    rawUrl,
    saveToHistory: options?.saveToHistory ?? true,
    category: options?.category ?? "links",
  });
}

export async function checkEmailHeadersOffline(
  rawHeaders: string,
  saveToHistory = true
): Promise<HeaderCheckResult> {
  if (!isTauriRuntime()) {
    return fallbackAnalyzeHeaders(rawHeaders);
  }
  return invoke<HeaderCheckResult>("check_email_headers", {
    rawHeaders,
    saveToHistory,
  });
}

export async function checkMessageScamOffline(
  rawText: string,
  saveToHistory = true
): Promise<MessageCheckResult> {
  if (!isTauriRuntime()) {
    return fallbackAnalyzeMessage(rawText);
  }
  return invoke<MessageCheckResult>("check_message_scam", {
    rawText,
    saveToHistory,
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (isTauriRuntime()) {
    try {
      await writeText(text);
      return true;
    } catch {
      // fall through
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function readFromClipboard(): Promise<string> {
  if (isTauriRuntime()) {
    try {
      return (await readText()) ?? "";
    } catch {
      // fall through
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.readText) {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return "";
    }
  }
  return "";
}
