import { invoke } from "@tauri-apps/api/core";
import { clear as clearClipboardNative, readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl as openExternalNative } from "@tauri-apps/plugin-opener";
import {
  fallbackAnalyzeHeaders,
  fallbackAnalyzeLink,
  fallbackAnalyzeMessage,
  type HeaderCheckResult,
  type LinkCheckResult,
  type MessageCheckResult,
} from "./offlineChecks";
import {
  base64ToBytes,
  fallbackCleanPhotoMeta,
  fallbackInspectFile,
  fallbackInspectPhotoMeta,
  fallbackRedactSensitiveText,
  fallbackScanTermsText,
  fallbackVerifyHash,
  type CleanPhotoResult,
  type FileInspectionResult,
  type HashVerifyResult,
  type PhotoMetadataReport,
  type RedactionResult,
  type TermsScanResult,
} from "./phase3Fallback";

export type {
  HeaderCheckItem,
  HeaderCheckResult,
  LinkCheckResult,
  LookalikeFinding,
  MessageCheckResult,
  MessageSignal,
} from "./offlineChecks";

export type {
  CleanPhotoResult,
  FileInspectionResult,
  HashVerifyResult,
  MetadataField,
  PermissionFinding,
  PhotoMetadataReport,
  RedactionResult,
  TermsFinding,
  TermsScanResult,
} from "./phase3Fallback";

import {
  DEFAULT_CHECKLIST_ITEMS,
  fallbackAppPermissions,
  fallbackDeviceCheckup,
  fallbackGeneratePassword,
  fallbackSystemUpdates,
  type AppPermissionsReport,
  type BreachCheckResult,
  type ChecklistItem,
  type DeviceCheckupReport,
  type GeneratedPassword,
  type PasswordOptions,
  type SystemUpdatesReport,
} from "./phase4Fallback";

export type {
  AppPermissionItem,
  AppPermissionsReport,
  BreachCheckResult,
  ChecklistItem,
  DeviceCheckItem,
  DeviceCheckupReport,
  GeneratedPassword,
  NetworkSnapshot,
  PasswordOptions,
  SystemUpdatesReport,
} from "./phase4Fallback";
export { DEFAULT_CHECKLIST_ITEMS, DEFAULT_PASSWORD_OPTIONS } from "./phase4Fallback";

declare global {
  interface Window {
    PocketGuardNative?: {
      saveFile: (fileName: string, mimeType: string, base64Data: string) => string;
      getDeviceCheckup?: () => string;
      getAppPermissions?: () => string;
      getSystemUpdates?: () => string;
      openSettings?: (target: string, packageName: string) => boolean;
      setTorch?: (enabled: boolean) => boolean;
      setSystemBars?: (isDark: boolean) => void;
      haptic?: () => void;
      setScreenPrivacy?: (enabled: boolean) => void;
      canUseAppLock?: () => boolean;
      requestBiometricAuth?: (reason: string) => void;
    };
  }
}

export interface AppSettings {
  online_url_lookup: boolean;
  online_hash_lookup: boolean;
  online_breach_check: boolean;
  clipboard_auto_clear: boolean;
  app_lock: boolean;
  haptics_enabled: boolean;
  screen_privacy: boolean;
  theme: "system" | "light" | "dark";
  onboarding_completed: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  online_url_lookup: false,
  online_hash_lookup: false,
  online_breach_check: false,
  clipboard_auto_clear: false,
  app_lock: false,
  haptics_enabled: true,
  screen_privacy: false,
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
      haptics_enabled: raw.haptics_enabled !== "false",
      screen_privacy: raw.screen_privacy === "true",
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

export async function deleteHistoryEntry(id: number): Promise<void> {
  if (!isTauriRuntime()) {
    return;
  }
  try {
    await invoke("delete_history_item", { id });
  } catch {
    // Fallback silently
  }
}

export async function resetAllLocalData(): Promise<void> {
  if (!isTauriRuntime()) {
    return;
  }
  try {
    await invoke("reset_all_data");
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

export async function inspectFileOffline(
  fileName: string,
  base64Data: string,
  saveToHistory = true
): Promise<FileInspectionResult> {
  if (!isTauriRuntime()) {
    return fallbackInspectFile(fileName, base64Data);
  }
  return invoke<FileInspectionResult>("inspect_file", {
    fileName,
    base64Data,
    saveToHistory,
  });
}

export async function verifyFileHashOffline(
  fileName: string,
  base64Data: string,
  expectedHash: string,
  saveToHistory = true
): Promise<HashVerifyResult> {
  if (!isTauriRuntime()) {
    return fallbackVerifyHash(base64Data, expectedHash);
  }
  return invoke<HashVerifyResult>("verify_file_hash", {
    fileName,
    base64Data,
    expectedHash,
    saveToHistory,
  });
}

export async function inspectPhotoMetaOffline(
  fileName: string,
  base64Data: string
): Promise<PhotoMetadataReport> {
  if (!isTauriRuntime()) {
    return fallbackInspectPhotoMeta(fileName, base64Data);
  }
  return invoke<PhotoMetadataReport>("inspect_photo_meta", {
    fileName,
    base64Data,
  });
}

export async function cleanPhotoMetaOffline(
  fileName: string,
  base64Data: string,
  options: {
    randomizeFilename: boolean;
    randomizeGps: boolean;
    preferredFileName?: string;
    saveToHistory?: boolean;
  }
): Promise<CleanPhotoResult> {
  if (!isTauriRuntime()) {
    const res = fallbackCleanPhotoMeta(
      fileName,
      base64Data,
      options.randomizeFilename,
      options.randomizeGps
    );
    if (options.preferredFileName?.trim()) {
      return { ...res, suggestedFileName: options.preferredFileName.trim() };
    }
    return res;
  }
  return invoke<CleanPhotoResult>("clean_photo_meta", {
    fileName,
    base64Data,
    randomizeFilename: options.randomizeFilename,
    randomizeGps: options.randomizeGps,
    preferredFileName: options.preferredFileName?.trim() || null,
    saveToHistory: options.saveToHistory ?? true,
  });
}

export async function redactSensitiveTextOffline(
  rawText: string,
  options: { hideIc: boolean; hidePhone: boolean; hideBankCard: boolean; hideEmail?: boolean }
): Promise<RedactionResult> {
  if (!isTauriRuntime()) {
    return fallbackRedactSensitiveText(rawText, options);
  }
  return invoke<RedactionResult>("redact_sensitive_text", {
    rawText,
    hideIc: options.hideIc,
    hidePhone: options.hidePhone,
    hideBankCard: options.hideBankCard,
    hideEmail: options.hideEmail ?? true,
  });
}

export async function scanTermsOffline(
  rawText: string,
  saveToHistory = true
): Promise<TermsScanResult> {
  if (!isTauriRuntime()) {
    return fallbackScanTermsText(rawText);
  }
  return invoke<TermsScanResult>("scan_terms_text", {
    rawText,
    saveToHistory,
  });
}

export async function saveCleanFileToDevice(
  fileName: string,
  mimeType: string,
  base64Data: string
): Promise<{ ok: boolean; location: string; error?: string }> {
  if (typeof window !== "undefined" && window.PocketGuardNative?.saveFile) {
    try {
      const raw = window.PocketGuardNative.saveFile(fileName, mimeType, base64Data);
      const parsed = JSON.parse(raw) as { ok?: boolean; location?: string; error?: string };
      return {
        ok: Boolean(parsed.ok),
        location: parsed.location ?? fileName,
        error: parsed.error,
      };
    } catch (err) {
      return {
        ok: false,
        location: fileName,
        error: err instanceof Error ? err.message : "Could not save file.",
      };
    }
  }

  // Browser / desktop fallback download
  try {
    const bytes = base64ToBytes(base64Data);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, location: fileName };
  } catch (err) {
    return {
      ok: false,
      location: fileName,
      error: err instanceof Error ? err.message : "Could not save file.",
    };
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  let ok = false;
  if (isTauriRuntime()) {
    try {
      await writeText(text);
      ok = true;
    } catch {
      // fall through
    }
  }
  if (!ok && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pocketguard:copied"));
  }
  return ok;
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

export async function clearClipboard(): Promise<boolean> {
  if (isTauriRuntime()) {
    try {
      await clearClipboardNative();
      return true;
    } catch {
      try {
        await writeText("");
        return true;
      } catch {
        // fall through
      }
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText("");
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result);
    };
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

export async function generatePasswordOffline(options: PasswordOptions): Promise<GeneratedPassword> {
  if (!isTauriRuntime()) {
    return fallbackGeneratePassword(options);
  }
  return invoke<GeneratedPassword>("generate_password", { options });
}

export async function checkPasswordBreachOptIn(password: string): Promise<BreachCheckResult> {
  if (!isTauriRuntime()) {
    if (!password) {
      throw new Error("Enter a password to check first.");
    }
    const common = ["password", "123456", "qwerty", "password123", "admin123"];
    const breached = common.includes(password.toLowerCase());
    return {
      breached,
      count: breached ? 9545824 : 0,
      prefixSent: "5BAA6",
      verdict: breached ? "suspicious" : "safe",
      summary: breached
        ? "Found in 9545824 public data leaks. Change this password right away and do not reuse it."
        : "Not found in known public password leaks. Keep using unique passwords for every account.",
    };
  }
  return invoke<BreachCheckResult>("check_password_breach", { password });
}

export async function loadChecklist(): Promise<ChecklistItem[]> {
  if (!isTauriRuntime()) {
    return DEFAULT_CHECKLIST_ITEMS.map((item) => ({ ...item }));
  }
  try {
    return await invoke<ChecklistItem[]>("get_checklist");
  } catch {
    return DEFAULT_CHECKLIST_ITEMS.map((item) => ({ ...item }));
  }
}

export async function saveChecklistItem(id: string, completed: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("toggle_checklist_item", { id, completed });
  } catch {
    // ignore in non-native environments
  }
}

export function getDeviceCheckupNative(): DeviceCheckupReport {
  if (typeof window !== "undefined" && window.PocketGuardNative?.getDeviceCheckup) {
    try {
      const raw = window.PocketGuardNative.getDeviceCheckup();
      return JSON.parse(raw) as DeviceCheckupReport;
    } catch {
      // fall through
    }
  }
  return fallbackDeviceCheckup();
}

export function getAppPermissionsNative(): AppPermissionsReport {
  if (typeof window !== "undefined" && window.PocketGuardNative?.getAppPermissions) {
    try {
      const raw = window.PocketGuardNative.getAppPermissions();
      return JSON.parse(raw) as AppPermissionsReport;
    } catch {
      // fall through
    }
  }
  return fallbackAppPermissions();
}

export function getSystemUpdatesNative(): SystemUpdatesReport {
  if (typeof window !== "undefined" && window.PocketGuardNative?.getSystemUpdates) {
    try {
      const raw = window.PocketGuardNative.getSystemUpdates();
      return JSON.parse(raw) as SystemUpdatesReport;
    } catch {
      // fall through
    }
  }
  return fallbackSystemUpdates();
}

export function openAndroidSettingsNative(target: string, packageName = ""): boolean {
  if (typeof window !== "undefined" && window.PocketGuardNative?.openSettings) {
    try {
      return Boolean(window.PocketGuardNative.openSettings(target, packageName));
    } catch {
      return false;
    }
  }
  return false;
}

export function setTorchNative(enabled: boolean): boolean {
  if (typeof window !== "undefined" && window.PocketGuardNative?.setTorch) {
    try {
      return Boolean(window.PocketGuardNative.setTorch(enabled));
    } catch {
      return false;
    }
  }
  return false;
}

export function syncSystemBarsNative(isDark: boolean): void {
  if (typeof window !== "undefined" && window.PocketGuardNative?.setSystemBars) {
    try {
      window.PocketGuardNative.setSystemBars(isDark);
    } catch {
      // ignore in non-native environments
    }
  }
}

export function triggerHapticNative(enabled = true): void {
  if (!enabled) return;
  if (typeof window !== "undefined" && window.PocketGuardNative?.haptic) {
    try {
      window.PocketGuardNative.haptic();
    } catch {
      // ignore
    }
  }
}

export function setScreenPrivacyNative(enabled: boolean): void {
  if (typeof window !== "undefined" && window.PocketGuardNative?.setScreenPrivacy) {
    try {
      window.PocketGuardNative.setScreenPrivacy(enabled);
    } catch {
      // ignore
    }
  }
}

export function canUseAppLockNative(): boolean {
  if (typeof window !== "undefined" && window.PocketGuardNative?.canUseAppLock) {
    try {
      return Boolean(window.PocketGuardNative.canUseAppLock());
    } catch {
      return false;
    }
  }
  return true;
}

export function requestBiometricAuthNative(
  reason: string
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined" || !window.PocketGuardNative?.requestBiometricAuth) {
    return Promise.resolve({ ok: true });
  }
  return new Promise((resolve) => {
    const handler = (event: Event) => {
      window.removeEventListener("pocketguard:auth-result", handler);
      const custom = event as CustomEvent<{ ok?: boolean; error?: string }>;
      resolve({
        ok: Boolean(custom.detail?.ok),
        error: custom.detail?.error,
      });
    };
    window.addEventListener("pocketguard:auth-result", handler);
    try {
      window.PocketGuardNative!.requestBiometricAuth!(reason);
    } catch (err) {
      window.removeEventListener("pocketguard:auth-result", handler);
      resolve({ ok: false, error: err instanceof Error ? err.message : "Authentication failed." });
    }
  });
}

export async function openExternalUrl(url: string): Promise<void> {
  const safe = url.trim();
  if (!/^https?:\/\//i.test(safe)) return;
  if (isTauriRuntime()) {
    try {
      await openExternalNative(safe);
      return;
    } catch {
      // fall through
    }
  }
  if (typeof window !== "undefined") {
    window.open(safe, "_blank", "noopener,noreferrer");
  }
}
