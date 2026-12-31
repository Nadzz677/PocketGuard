import {
  Eraser,
  EyeOff,
  FileImage,
  FileWarning,
  Fingerprint,
  GlobeLock,
  KeyRound,
  LifeBuoy,
  ListChecks,
  MailCheck,
  MessageSquareWarning,
  ScanEye,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Stamp,
  Unlink,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import type { ToolCategory, ToolId } from "../../types/navigation";

export interface ToolDefinition {
  id: ToolId;
  title: string;
  subtitle: string;
  section: Exclude<ToolCategory, "all">;
  sectionTitle: string;
  icon: LucideIcon;
  accent: string;
  keywords?: string[];
  optionalOnline?: boolean;
  needsInput?: boolean;
  inputPlaceholder?: string;
  explainer: string;
}

export const TOOLS_CATALOG: ToolDefinition[] = [
  {
    id: "link-cleaner",
    title: "Link cleaner",
    subtitle: "Strip tracking tags and unwrap redirects",
    section: "links",
    sectionTitle: "Links & messages",
    icon: Unlink,
    accent: "#0D9488",
    keywords: ["url", "tracker", "utm", "fbclid", "redirect", "check link"],
    needsInput: true,
    inputPlaceholder: "Paste a link with tracking tags...",
    explainer:
      "When you share a link from an email or app, hidden tags let companies track where you clicked it from. This strips those tags so you share the clean link.",
  },
  {
    id: "message-scam",
    title: "Message scam check",
    subtitle: "Spot OTP tricks, fake jobs, and scam texts",
    section: "links",
    sectionTitle: "Links & messages",
    icon: MessageSquareWarning,
    accent: "#D97706",
    keywords: ["sms", "whatsapp", "otp", "tac", "phishing", "scam"],
    needsInput: true,
    inputPlaceholder: "Paste a suspicious SMS or chat message...",
    explainer:
      "Paste any suspicious SMS, WhatsApp, or email text here. PocketGuard checks offline for urgency tricks, OTP requests, and fake links.",
  },
  {
    id: "email-header",
    title: "Email header check",
    subtitle: "See if a sender is spoofed (SPF, DKIM, DMARC)",
    section: "links",
    sectionTitle: "Links & messages",
    icon: MailCheck,
    accent: "#6366F1",
    keywords: ["spf", "dkim", "dmarc", "return-path", "spoof", "mail"],
    needsInput: true,
    inputPlaceholder: "Paste raw email headers here...",
    explainer:
      "Every email carries a hidden shipping label showing where it really came from. This checks that label to spot fake senders.",
  },
  {
    id: "lookalike-viewer",
    title: "Lookalike viewer",
    subtitle: "Catch hidden fake letters in links",
    section: "links",
    sectionTitle: "Links & messages",
    icon: ScanEye,
    accent: "#D97706",
    keywords: ["homograph", "punycode", "fake domain", "paypal", "bank"],
    needsInput: true,
    inputPlaceholder: "Enter or paste a web address...",
    explainer:
      "Scammers swap lookalike letters like the number 1 instead of the letter l to build fake sites. This zooms in so you can spot the trick right away.",
  },
  {
    id: "file-inspector",
    title: "File, APK & photo inspector",
    subtitle: "Check file headers, APK permissions & GPS tags",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: FileImage,
    accent: "#0284C7",
    keywords: ["apk", "exif", "gps", "photo", "metadata", "pdf", "strip"],
    explainer:
      "Check any photo, PDF, or APK safely on your phone. PocketGuard checks real file headers, APK permissions, SHA-256 fingerprints, and hidden GPS photo tags without running the file.",
  },
  {
    id: "id-watermark",
    title: "ID photo watermark",
    subtitle: "Add safe-use text before sharing",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: Stamp,
    accent: "#16A34A",
    keywords: ["ic", "passport", "kyc", "rental", "bank", "stamp"],
    explainer:
      "Sending a photo of your ID can be risky if someone reuses it. Adding light text across it shows who it was meant for and keeps it safe.",
  },
  {
    id: "text-redactor",
    title: "Sensitive text redactor",
    subtitle: "Hide IC, phone, email, or bank numbers",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: EyeOff,
    accent: "#8B5CF6",
    keywords: ["mask", "hide", "mykad", "nric", "card", "email", "phone"],
    needsInput: true,
    inputPlaceholder: "Paste text containing IC, phone, email, or card numbers...",
    explainer:
      "Need to forward a message or receipt without giving away private details? This automatically swaps IC, phone, email, and card numbers with hidden placeholders.",
  },
  {
    id: "terms-scanner",
    title: "Terms & privacy scanner",
    subtitle: "Spot sneaky clauses before you agree",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: FileWarning,
    accent: "#0284C7",
    keywords: ["tos", "policy", "auto-renew", "arbitration", "ai"],
    needsInput: true,
    inputPlaceholder: "Paste terms or privacy policy text...",
    explainer:
      "Long terms and privacy policies hide things like auto-renewals or data sharing. Paste any text here to highlight the parts worth knowing.",
  },
  {
    id: "file-hash",
    title: "File hash verifier",
    subtitle: "Confirm a download matches its SHA-256",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: Fingerprint,
    accent: "#0D9488",
    keywords: ["sha256", "checksum", "download", "verify"],
    needsInput: true,
    inputPlaceholder: "Paste expected SHA-256 code...",
    explainer:
      "Every file has a unique code like a digital fingerprint. If it matches the code on the official download page, the file was not tampered with.",
  },
  {
    id: "clipboard-cleaner",
    title: "Clipboard cleaner",
    subtitle: "Clear copied text in one tap",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: Eraser,
    accent: "#E11D48",
    keywords: ["copy", "paste", "wipe", "otp", "auto-clear"],
    explainer:
      "Passwords and one-time codes stay in your phone's clipboard after you copy them. This wipes it clean so other apps cannot read them.",
  },
  {
    id: "wifi-checkup",
    title: "Device & Wi-Fi checkup",
    subtitle: "Check Wi-Fi, screen lock, USB debugging & patches",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: Wifi,
    accent: "#16A34A",
    keywords: ["wifi", "network", "usb", "adb", "screen lock", "checkup"],
    explainer:
      "A quick offline health check of your phone's connection, screen lock, USB debugging, security patch, and app permissions.",
  },
  {
    id: "app-permissions",
    title: "App permissions",
    subtitle: "See camera, mic & location access",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: SlidersHorizontal,
    accent: "#2563EB",
    keywords: ["camera", "mic", "location", "contacts", "sms", "audit"],
    explainer:
      "Some apps ask for access they do not really need, like a flashlight wanting your location. This lists who can see what so you can turn off extras.",
  },
  {
    id: "password-generator",
    title: "Password generator",
    subtitle: "Make strong passwords & test strength offline",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: KeyRound,
    accent: "#16A34A",
    keywords: ["passphrase", "strength", "random", "secure"],
    explainer:
      "Reusing the same password puts all your accounts at risk if one leaks. This creates a fresh, hard-to-guess password right on your phone.",
  },
  {
    id: "password-breach",
    title: "Password breach check",
    subtitle: "Opt-in check for leaked passwords",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: ShieldAlert,
    accent: "#D97706",
    keywords: ["hibp", "pwned", "leak", "breach"],
    optionalOnline: true,
    explainer:
      "Checks if a password ever appeared in public data leaks. It stays off unless you switch it on, and your full password never leaves your phone.",
  },
  {
    id: "private-dns",
    title: "Private DNS guide",
    subtitle: "Block sketchy domains on Android",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: GlobeLock,
    accent: "#0891B2",
    keywords: ["quad9", "cloudflare", "adguard", "dns", "block"],
    explainer:
      "DNS is your phone's address book for the web. Switching to a safe one blocks known scam and phishing sites automatically in every app.",
  },
  {
    id: "account-checklist",
    title: "Account checklist",
    subtitle: "6 big essentials & 8 everyday habits",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: ListChecks,
    accent: "#0D9488",
    keywords: ["2fa", "whatsapp", "google", "recovery", "banking", "sim"],
    explainer:
      "Big essentials and small everyday habits that stop most account takeovers. Tick each one off as you go. Your progress stays on this phone.",
  },
  {
    id: "emergency-playbook",
    title: "Emergency playbook",
    subtitle: "What to do if you tapped a scam",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: LifeBuoy,
    accent: "#DC2626",
    keywords: ["hacked", "scam call", "lost phone", "otp", "apk", "recovery"],
    explainer:
      "Pick what happened below and follow the steps in order. Stay calm, move fast, and lock down your main accounts first.",
  },
  {
    id: "system-updates",
    title: "System updates",
    subtitle: "Check Android OS, patch & Play services",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: Smartphone,
    accent: "#6366F1",
    keywords: ["android", "patch", "play services", "webview", "os"],
    explainer:
      "Android and security updates fix holes scammers use to break in. This checks if your OS version, security patch, and Google Play services look current.",
  },
];
