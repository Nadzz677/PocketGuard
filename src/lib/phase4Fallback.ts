import type { VerdictStatus } from "../components/ui";

export interface PasswordOptions {
  mode: "random" | "passphrase";
  length: number;
  wordCount: number;
  includeUpper: boolean;
  includeLower: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
  avoidLookalikes: boolean;
  separator: string;
  addNumberSuffix: boolean;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  mode: "random",
  length: 16,
  wordCount: 4,
  includeUpper: true,
  includeLower: true,
  includeNumbers: true,
  includeSymbols: true,
  avoidLookalikes: true,
  separator: "-",
  addNumberSuffix: true,
};

export interface GeneratedPassword {
  value: string;
  entropyBits: number;
  strength: "weak" | "fair" | "strong" | "very_strong";
  strengthLabel: string;
}

export interface BreachCheckResult {
  breached: boolean;
  count: number;
  prefixSent: string;
  verdict: VerdictStatus;
  summary: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  subtitle: string;
  completed: boolean;
}

export const DEFAULT_CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: "email_2fa", title: "Turn on 2-step login on email", subtitle: "Gmail or Outlook", completed: false },
  { id: "unique_bank_pw", title: "Use a unique bank password", subtitle: "Different from every other app", completed: false },
  { id: "chat_pin", title: "Add chat PIN lock", subtitle: "WhatsApp or Telegram 2-step PIN", completed: false },
  { id: "sim_lock_pin", title: "Lock your SIM or telco account", subtitle: "Stops SIM-swap OTP theft", completed: false },
  { id: "recovery_codes", title: "Save recovery codes offline", subtitle: "Print or store safely at home", completed: false },
  { id: "bank_alerts", title: "Turn on instant bank alerts", subtitle: "Notify on every card or transfer", completed: false },
  { id: "google_devices", title: "Review saved Google devices", subtitle: "Sign out old phones or laptops", completed: false },
  { id: "social_privacy", title: "Limit phone lookup on social apps", subtitle: "Instagram, TikTok & Facebook", completed: false },
  { id: "email_forwarding", title: "Check hidden email forwarding", subtitle: "Confirm no unknown rules exist", completed: false },
  { id: "app_logins", title: "Remove old third-party app logins", subtitle: "Clean up 'Sign in with Google'", completed: false },
  { id: "cloud_backup", title: "Check encrypted phone backup", subtitle: "Keep photos & contacts safe if lost", completed: false },
  { id: "find_my_device", title: "Confirm Find My Device is on", subtitle: "Lock or erase remotely if stolen", completed: false },
  { id: "browser_autofill", title: "Review saved cards in browsers", subtitle: "Remove cards from unused browsers", completed: false },
  { id: "recovery_contact", title: "Update recovery phone & email", subtitle: "Remove old numbers you no longer own", completed: false },
];

export interface NetworkSnapshot {
  transport: string;
  hasWifi: boolean;
  hasVpn: boolean;
  captivePortal: boolean;
  validated: boolean;
  privateDnsActive: boolean;
  privateDnsHost: string;
}

export interface DeviceCheckItem {
  id: string;
  title: string;
  status: "pass" | "warn";
  detail: string;
  tip: string;
  actionTarget: string;
}

export interface DeviceCheckupReport {
  passedCount: number;
  totalCount: number;
  headline: string;
  network: NetworkSnapshot;
  checks: DeviceCheckItem[];
}

export interface AppPermissionItem {
  packageName: string;
  appName: string;
  isSystem: boolean;
  permissions: Array<"camera" | "mic" | "location" | "contacts" | "sms" | "calls">;
}

export interface AppPermissionsReport {
  totalScanned: number;
  apps: AppPermissionItem[];
}

export interface SystemUpdatesReport {
  deviceName: string;
  androidRelease: string;
  sdkInt: number;
  securityPatch: string;
  patchAgeMonths: number;
  playServicesVersion: string;
  webViewVersion: string;
}

const FALLBACK_WORDS = [
  "amber", "anchor", "breeze", "cedar", "clover", "cobalt", "compass", "coral",
  "falcon", "forest", "glacier", "harbor", "indigo", "lantern", "meadow", "ocean",
  "pebble", "quartz", "river", "saffron", "shield", "summit", "velvet", "willow",
];

function randomInt(max: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function fallbackGeneratePassword(opts: PasswordOptions): GeneratedPassword {
  if (opts.mode === "passphrase") {
    const count = Math.min(6, Math.max(3, opts.wordCount));
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      parts.push(FALLBACK_WORDS[randomInt(FALLBACK_WORDS.length)]);
    }
    if (opts.addNumberSuffix) {
      parts.push(String(10 + randomInt(90)));
    }
    const entropyBits = Math.round(count * 7.2 + (opts.addNumberSuffix ? 6.5 : 0));
    const strength = entropyBits >= 85 ? "very_strong" : entropyBits >= 60 ? "strong" : entropyBits >= 40 ? "fair" : "weak";
    const strengthLabel =
      strength === "very_strong" ? "Very strong" : strength === "strong" ? "Strong" : strength === "fair" ? "Fair" : "Weak";
    return {
      value: parts.join(opts.separator || "-"),
      entropyBits,
      strength,
      strengthLabel,
    };
  }

  const length = Math.min(32, Math.max(8, opts.length));
  const pools: string[] = [];
  if (opts.includeLower) pools.push(opts.avoidLookalikes ? "abcdefghijkmnopqrstuvwxyz" : "abcdefghijklmnopqrstuvwxyz");
  if (opts.includeUpper) pools.push(opts.avoidLookalikes ? "ABCDEFGHJKLMNPQRSTUVWXYZ" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  if (opts.includeNumbers) pools.push(opts.avoidLookalikes ? "23456789" : "0123456789");
  if (opts.includeSymbols) pools.push("!@#$%^&*-_=+?");
  if (pools.length === 0) pools.push("abcdefghijkmnopqrstuvwxyz", "23456789");

  const combined = pools.join("");
  const chars: string[] = pools.map((p) => p[randomInt(p.length)]);
  while (chars.length < length) {
    chars.push(combined[randomInt(combined.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const entropyBits = Math.round(Math.log2(combined.length) * length);
  const strength = entropyBits >= 85 ? "very_strong" : entropyBits >= 60 ? "strong" : entropyBits >= 40 ? "fair" : "weak";
  const strengthLabel =
    strength === "very_strong" ? "Very strong" : strength === "strong" ? "Strong" : strength === "fair" ? "Fair" : "Weak";

  return {
    value: chars.slice(0, length).join(""),
    entropyBits,
    strength,
    strengthLabel,
  };
}

export function fallbackDeviceCheckup(): DeviceCheckupReport {
  return {
    passedCount: 4,
    totalCount: 5,
    headline: "USB debugging check runs live on Android.",
    network: {
      transport: "Wi-Fi",
      hasWifi: true,
      hasVpn: false,
      captivePortal: false,
      validated: true,
      privateDnsActive: false,
      privateDnsHost: "",
    },
    checks: [
      {
        id: "wifi",
        title: "Wi-Fi & network safety",
        status: "pass",
        detail: "Wi-Fi connected. Turn on Private DNS for extra scam-domain blocking.",
        tip: "Open Private DNS guide to add scam blocking.",
        actionTarget: "wifi",
      },
      {
        id: "screen_lock",
        title: "Screen lock protection",
        status: "pass",
        detail: "PIN, password, or biometric lock is enabled.",
        tip: "Set a strong 6-digit PIN or biometric lock in Android Security settings.",
        actionTarget: "security",
      },
      {
        id: "usb_debugging",
        title: "USB debugging",
        status: "warn",
        detail: "USB debugging is currently on. Turn it off when you are not testing.",
        tip: "Open Developer options and switch off USB debugging when done.",
        actionTarget: "developer",
      },
      {
        id: "os_patch",
        title: "Android security patch",
        status: "pass",
        detail: "Security patch looks up to date.",
        tip: "Check Android System updates to install the latest security fixes.",
        actionTarget: "system_update",
      },
      {
        id: "permissions",
        title: "Sensitive app access",
        status: "pass",
        detail: "Review installed apps with camera, mic, or location access.",
        tip: "Review App permissions and remove access from apps you rarely use.",
        actionTarget: "app_permissions",
      },
    ],
  };
}

export function fallbackAppPermissions(): AppPermissionsReport {
  return {
    totalScanned: 24,
    apps: [
      {
        packageName: "com.example.camera",
        appName: "Camera & Gallery",
        isSystem: false,
        permissions: ["camera", "location"],
      },
      {
        packageName: "com.example.chat",
        appName: "Messenger",
        isSystem: false,
        permissions: ["camera", "mic", "contacts"],
      },
    ],
  };
}

export function fallbackSystemUpdates(): SystemUpdatesReport {
  return {
    deviceName: "Android device (preview)",
    androidRelease: "15",
    sdkInt: 35,
    securityPatch: "2026-11-05",
    patchAgeMonths: 1,
    playServicesVersion: "25.44.32",
    webViewVersion: "132.0.6834.122",
  };
}
