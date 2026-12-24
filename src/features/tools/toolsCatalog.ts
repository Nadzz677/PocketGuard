import {
  BadgeCheck,
  ClipboardX,
  EyeOff,
  FileCheck2,
  FileSearch,
  GlobeLock,
  KeyRound,
  LifeBuoy,
  Link2,
  ListChecks,
  MailSearch,
  ScanEye,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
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
  optionalOnline?: boolean;
  needsInput?: boolean;
  inputPlaceholder?: string;
  explainer: string;
}

export const TOOLS_CATALOG: ToolDefinition[] = [
  {
    id: "link-cleaner",
    title: "Link cleaner",
    subtitle: "Strip tracking tags from URLs",
    section: "links",
    sectionTitle: "Links & messages",
    icon: Link2,
    accent: "#0F766E",
    needsInput: true,
    inputPlaceholder: "Paste a link with tracking tags...",
    explainer:
      "When you share a link from an email or app, hidden tags let companies track where you clicked it from. This strips those tags so you share the clean link.",
  },
  {
    id: "email-header",
    title: "Email header check",
    subtitle: "See if a sender is spoofed",
    section: "links",
    sectionTitle: "Links & messages",
    icon: MailSearch,
    accent: "#4338CA",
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
    accent: "#B45309",
    needsInput: true,
    inputPlaceholder: "Enter or paste a web address...",
    explainer:
      "Scammers swap lookalike letters like the number 1 instead of the letter l to build fake sites. This zooms in so you can spot the trick right away.",
  },
  {
    id: "id-watermark",
    title: "ID photo watermark",
    subtitle: "Add safe-use text before sharing",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: BadgeCheck,
    accent: "#15803D",
    explainer:
      "Sending a photo of your ID can be risky if someone reuses it. Adding light text across it shows who it was meant for and keeps it safe.",
  },
  {
    id: "text-redactor",
    title: "Sensitive text redactor",
    subtitle: "Hide IC, phone, or bank numbers",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: EyeOff,
    accent: "#6D28D9",
    needsInput: true,
    inputPlaceholder: "Paste text containing IC, phone, or card numbers...",
    explainer:
      "Need to forward a message or receipt without giving away private details? This automatically swaps IC, phone, and card numbers with hidden placeholders.",
  },
  {
    id: "terms-scanner",
    title: "Terms & privacy scanner",
    subtitle: "Spot sneaky clauses before you agree",
    section: "files",
    sectionTitle: "Files & privacy",
    icon: FileSearch,
    accent: "#0369A1",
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
    icon: FileCheck2,
    accent: "#0F766E",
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
    icon: ClipboardX,
    accent: "#BE123C",
    explainer:
      "Passwords and one-time codes stay in your phone's clipboard after you copy them. This wipes it clean so other apps cannot read them.",
  },
  {
    id: "app-permissions",
    title: "App permissions",
    subtitle: "See camera, mic & location access",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: ShieldCheck,
    accent: "#1D4ED8",
    explainer:
      "Some apps ask for access they do not really need, like a flashlight wanting your location. This lists who can see what so you can turn off extras.",
  },
  {
    id: "password-generator",
    title: "Password generator",
    subtitle: "Make strong passwords offline",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: KeyRound,
    accent: "#15803D",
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
    accent: "#B45309",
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
    accent: "#0E7490",
    explainer:
      "DNS is your phone's address book for the web. Switching to a safe one blocks known scam and phishing sites automatically in every app.",
  },
  {
    id: "account-checklist",
    title: "Account checklist",
    subtitle: "Lock down email, banking & chats",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: ListChecks,
    accent: "#0F766E",
    explainer:
      "Five small habits that stop most account takeovers. Tick each one off as you go. Your progress stays on this phone.",
  },
  {
    id: "emergency-playbook",
    title: "Emergency playbook",
    subtitle: "What to do if you tapped a scam",
    section: "phone",
    sectionTitle: "Phone & accounts",
    icon: LifeBuoy,
    accent: "#B91C1C",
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
    accent: "#3730A3",
    explainer:
      "Android and security updates fix holes scammers use to break in. This checks if your OS version, security patch, and Google Play services look current.",
  },
];
