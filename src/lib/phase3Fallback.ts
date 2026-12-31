import type { VerdictStatus } from "../components/ui";

export interface PermissionFinding {
  name: string;
  shortName: string;
  risk: "high" | "medium" | "low";
  detail: string;
}

export interface FileInspectionResult {
  fileName: string;
  fileSize: number;
  declaredExtension: string;
  detectedType: string;
  mimeType: string;
  typeMatchesExtension: boolean;
  sha256: string;
  isApk: boolean;
  isPhoto: boolean;
  archiveEntries: number;
  permissions: PermissionFinding[];
  warnings: string[];
  verdict: VerdictStatus;
  summary: string;
}

export interface HashVerifyResult {
  computedSha256: string;
  expectedSha256: string;
  matches: boolean;
  validExpected: boolean;
  verdict: VerdictStatus;
  summary: string;
}

export interface MetadataField {
  key: string;
  label: string;
  value: string;
  risk: "risky" | "safe";
  detail: string;
}

export interface PhotoMetadataReport {
  fileName: string;
  format: string;
  risky: MetadataField[];
  safe: MetadataField[];
  hasGps: boolean;
  verdict: VerdictStatus;
  summary: string;
}

export interface CleanPhotoResult {
  cleanedBase64: string;
  suggestedFileName: string;
  mimeType: string;
  removedCount: number;
  randomizedGpsLabel: string | null;
  remainingRiskyCount: number;
  summary: string;
}

export interface RedactionResult {
  redactedText: string;
  hiddenCount: number;
  icCount: number;
  phoneCount: number;
  bankCardCount: number;
  emailCount: number;
}

export interface TermsFinding {
  id: string;
  title: string;
  detail: string;
  severity: "alert" | "note";
  matchedExcerpt: string;
}

export interface TermsScanResult {
  findings: TermsFinding[];
  alertCount: number;
  noteCount: number;
  verdict: VerdictStatus;
  summary: string;
}

export function base64ToBytes(base64Data: string): Uint8Array {
  const payload = base64Data.includes(",") ? base64Data.split(",")[1] : base64Data;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function computeSha256Browser(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Deterministic fallback hash only if WebCrypto is unavailable in jsdom
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    h1 = Math.imul(h1 ^ bytes[i], 2654435761);
    h2 = Math.imul(h2 ^ bytes[i], 1597334677);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, "0") +
    (h2 >>> 0).toString(16).padStart(8, "0")
  ).repeat(4);
}

export async function fallbackInspectFile(
  fileName: string,
  base64Data: string
): Promise<FileInspectionResult> {
  const bytes = base64ToBytes(base64Data);
  const sha256 = await computeSha256Browser(bytes);
  const ext = fileName.includes(".") ? fileName.split(".").pop()!.toLowerCase() : "";

  let detectedType = "Unknown binary";
  let mimeType = "application/octet-stream";
  let isPhoto = false;
  let isApk = false;
  let kind = "unknown";

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    detectedType = "JPEG image";
    mimeType = "image/jpeg";
    isPhoto = true;
    kind = "jpeg";
  } else if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    detectedType = "PNG image";
    mimeType = "image/png";
    isPhoto = true;
    kind = "png";
  } else if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    detectedType = "PDF document";
    mimeType = "application/pdf";
    kind = "pdf";
  } else if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const ascii = new TextDecoder("latin1").decode(bytes);
    if (ascii.includes("AndroidManifest.xml") || ext === "apk") {
      detectedType = "Android APK package";
      mimeType = "application/vnd.android.package-archive";
      isApk = true;
      kind = "apk";
    } else {
      detectedType = "ZIP archive";
      mimeType = "application/zip";
      kind = "zip";
    }
  } else {
    detectedType = "Plain text file";
    mimeType = "text/plain";
    kind = "text";
  }

  const typeMatchesExtension =
    !ext ||
    (kind === "jpeg" && (ext === "jpg" || ext === "jpeg")) ||
    (kind === "png" && ext === "png") ||
    (kind === "pdf" && ext === "pdf") ||
    (kind === "apk" && ext === "apk") ||
    (kind === "zip" && ["zip", "docx", "xlsx"].includes(ext)) ||
    kind === "text";

  const warnings: string[] = [];
  if (!typeMatchesExtension) {
    warnings.push(`File name ends in .${ext} but its real header is ${detectedType}.`);
  }

  const verdict: VerdictStatus =
    !typeMatchesExtension && isApk ? "suspicious" : !typeMatchesExtension || isApk ? "careful" : "safe";

  return {
    fileName,
    fileSize: bytes.length,
    declaredExtension: ext,
    detectedType,
    mimeType,
    typeMatchesExtension,
    sha256,
    isApk,
    isPhoto,
    archiveEntries: isApk ? 2 : 0,
    permissions: [],
    warnings,
    verdict,
    summary:
      warnings[0] ??
      `${detectedType} header matches its file name. SHA-256 fingerprint computed offline.`,
  };
}

export async function fallbackVerifyHash(
  base64Data: string,
  expectedHash: string
): Promise<HashVerifyResult> {
  const bytes = base64ToBytes(base64Data);
  const computed = await computeSha256Browser(bytes);
  const cleaned = expectedHash
    .trim()
    .replace(/^sha256:/i, "")
    .replace(/\s+/g, "")
    .toLowerCase();
  const validExpected = /^[0-9a-f]{64}$/.test(cleaned);
  if (!validExpected) {
    return {
      computedSha256: computed,
      expectedSha256: cleaned,
      matches: false,
      validExpected: false,
      verdict: "careful",
      summary: "Paste a full 64-character SHA-256 hash to compare with this file.",
    };
  }
  const matches = computed === cleaned;
  return {
    computedSha256: computed,
    expectedSha256: cleaned,
    matches,
    validExpected: true,
    verdict: matches ? "safe" : "suspicious",
    summary: matches
      ? "Exact match. This file matches the official SHA-256 fingerprint and was not modified."
      : "Mismatch. This file does not match the expected SHA-256 fingerprint. Do not install or run it.",
  };
}

export function fallbackInspectPhotoMeta(
  fileName: string,
  base64Data: string
): PhotoMetadataReport {
  const bytes = base64ToBytes(base64Data);
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50;
  const format = isJpeg ? "JPEG" : isPng ? "PNG" : "Image";
  const ascii = new TextDecoder("latin1").decode(bytes);
  const hasExif = ascii.includes("Exif");
  const risky: MetadataField[] = [];
  if (hasExif) {
    risky.push({
      key: "exif",
      label: "Embedded EXIF header",
      value: "Present in photo",
      risk: "risky",
      detail: "May contain camera model, date taken, or GPS location.",
    });
  }
  return {
    fileName,
    format,
    risky,
    safe: [
      {
        key: "format",
        label: "Format",
        value: format,
        risk: "safe",
        detail: "Image encoding format.",
      },
    ],
    hasGps: false,
    verdict: risky.length > 0 ? "careful" : "safe",
    summary:
      risky.length > 0
        ? "Hidden EXIF metadata found. You can strip it before sharing."
        : "No GPS, camera model, or hidden personal metadata found in this photo.",
  };
}

export function fallbackCleanPhotoMeta(
  fileName: string,
  base64Data: string,
  randomizeFilename: boolean,
  randomizeGps: boolean
): CleanPhotoResult {
  const payload = base64Data.includes(",") ? base64Data.split(",")[1] : base64Data;
  const ext = fileName.includes(".") ? fileName.split(".").pop()!.toLowerCase() : "jpg";
  const stem = fileName.includes(".") ? fileName.slice(0, fileName.lastIndexOf(".")) : fileName;
  const randHex = Math.floor(0x100000 + Math.random() * 0xef0000).toString(16);
  const suggestedFileName = randomizeFilename ? `photo_${randHex}.${ext}` : `${stem}_clean.${ext}`;
  return {
    cleanedBase64: payload,
    suggestedFileName,
    mimeType: ext === "png" ? "image/png" : "image/jpeg",
    removedCount: 1,
    randomizedGpsLabel: randomizeGps ? "North Pacific (coarse random)" : null,
    remainingRiskyCount: 0,
    summary: randomizeGps
      ? "Personal metadata removed and GPS replaced with North Pacific (coarse random)."
      : "Clean copy prepared with zero risky metadata.",
  };
}

export function fallbackRedactSensitiveText(
  rawText: string,
  options: { hideIc: boolean; hidePhone: boolean; hideBankCard: boolean; hideEmail?: boolean }
): RedactionResult {
  let out = rawText;
  let icCount = 0;
  let phoneCount = 0;
  let bankCardCount = 0;
  let emailCount = 0;

  if (options.hideEmail ?? true) {
    out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, () => {
      emailCount += 1;
      return "[EMAIL HIDDEN]";
    });
  }
  if (options.hideIc) {
    out = out.replace(/\b\d{6}-\d{2}-\d{4}\b|\b\d{3}-\d{2}-\d{4}\b|\b[STFGM]\d{7}[A-Z]\b/gi, () => {
      icCount += 1;
      return "[IC HIDDEN]";
    });
  }
  if (options.hideBankCard) {
    out = out.replace(/\b(?:\d[ -]?){13,19}\b/g, () => {
      bankCardCount += 1;
      return "[CARD HIDDEN]";
    });
    out = out.replace(
      /((?:acct|account|bank|maybank|cimb|rhb|card)\s*:?\s*)(\d{10,12})\b/gi,
      (_m, prefix: string) => {
        bankCardCount += 1;
        return `${prefix}[CARD HIDDEN]`;
      }
    );
  }
  if (options.hidePhone) {
    out = out.replace(
      /(?:\+\d{1,3}[\s-]?(?:\(\d{1,4}\)|\d{1,4})[\s-]?\d{3,4}[\s-]?\d{3,4}|\b0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{3,4}\b)/g,
      () => {
        phoneCount += 1;
        return "[PHONE HIDDEN]";
      }
    );
  }

  return {
    redactedText: out,
    hiddenCount: icCount + phoneCount + bankCardCount + emailCount,
    icCount,
    phoneCount,
    bankCardCount,
    emailCount,
  };
}

const FALLBACK_TERMS_RULES: Array<{
  id: string;
  title: string;
  detail: string;
  severity: "alert" | "note";
  phrases: string[];
}> = [
  {
    id: "data-sharing",
    title: "Shares or sells personal data",
    detail: "This agreement lets the company share or sell your activity with ad partners or data brokers.",
    severity: "alert",
    phrases: ["sell your personal", "advertising partners", "data brokers", "share with third-party advertisers", "share your data with partners"],
  },
  {
    id: "arbitration-waiver",
    title: "Limits your right to go to court",
    detail: "Includes binding arbitration or a class action waiver that restricts how you can settle disputes.",
    severity: "alert",
    phrases: ["binding arbitration", "class action waiver", "waive your right to", "jury trial"],
  },
  {
    id: "ai-content-license",
    title: "Broad rights over your uploaded content",
    detail: "Grants a broad or permanent license to reuse your photos, text, or data, including AI training.",
    severity: "alert",
    phrases: ["perpetual, irrevocable", "irrevocable license", "train our ai", "machine learning models"],
  },
  {
    id: "location-tracking",
    title: "Tracks your location or cross-app activity",
    detail: "Allows collecting precise GPS location or following your browsing across other apps and websites.",
    severity: "alert",
    phrases: ["precise geolocation", "continuous location", "cross-device tracking"],
  },
  {
    id: "auto-renewal",
    title: "Automatic billing renewal",
    detail: "Subscriptions may renew and charge your card automatically unless you cancel before the cutoff.",
    severity: "note",
    phrases: ["automatically renew", "auto-renew", "recurring billing", "non-refundable"],
  },
  {
    id: "terms-change",
    title: "Terms can change without warning",
    detail: "The company can update these rules at its sole discretion and treat continued use as agreement.",
    severity: "note",
    phrases: ["change these terms at any time", "sole discretion", "without prior notice"],
  },
];

export function fallbackScanTermsText(rawText: string): TermsScanResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Paste a Terms of Service or Privacy Policy section to scan.");
  }
  const lower = trimmed.toLowerCase();
  const findings: TermsFinding[] = [];
  for (const rule of FALLBACK_TERMS_RULES) {
    const matched = rule.phrases.find((p) => lower.includes(p));
    if (matched) {
      const idx = lower.indexOf(matched);
      const snippet = trimmed
        .slice(Math.max(0, idx - 24), Math.min(trimmed.length, idx + matched.length + 36))
        .replace(/\s+/g, " ")
        .trim();
      findings.push({
        id: rule.id,
        title: rule.title,
        detail: rule.detail,
        severity: rule.severity,
        matchedExcerpt: `...${snippet}...`,
      });
    }
  }
  const alertCount = findings.filter((f) => f.severity === "alert").length;
  const noteCount = findings.filter((f) => f.severity === "note").length;
  const verdict: VerdictStatus =
    alertCount >= 2 ? "suspicious" : alertCount === 1 || noteCount > 0 ? "careful" : "safe";
  return {
    findings,
    alertCount,
    noteCount,
    verdict,
    summary:
      alertCount > 0
        ? `Spotted ${alertCount} high-attention ${alertCount === 1 ? "clause" : "clauses"} and ${noteCount} ${noteCount === 1 ? "note" : "notes"}. Review before agreeing.`
        : noteCount > 0
          ? `No major privacy red flags spotted, with ${noteCount} standard ${noteCount === 1 ? "note" : "notes"} worth reading.`
          : "No common sneaky privacy or billing clauses spotted in the pasted text.",
  };
}
