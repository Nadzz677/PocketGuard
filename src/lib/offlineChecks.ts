import type { VerdictStatus } from "../components/ui";

export interface LookalikeFinding {
  host: string;
  suspiciousChar: string;
  highlightIndex: number;
  looksLikeDomain: string;
  explanation: string;
}

export interface LinkCheckResult {
  normalizedUrl: string;
  cleanedUrl: string;
  host: string;
  removedParams: string[];
  verdict: VerdictStatus;
  reasons: string[];
  lookalike: LookalikeFinding | null;
}

export interface HeaderCheckItem {
  title: string;
  detail: string;
  status: "pass" | "careful" | "missing" | "fail";
}

export interface HeaderCheckResult {
  verdict: VerdictStatus;
  fromDomain: string;
  replyToDomain: string | null;
  spfStatus: string;
  dkimStatus: string;
  dmarcStatus: string;
  replyToMismatch: boolean;
  checks: HeaderCheckItem[];
  summary: string;
}

export interface MessageSignal {
  label: string;
  detail: string;
  severity: VerdictStatus;
}

export interface MessageCheckResult {
  verdict: VerdictStatus;
  signals: MessageSignal[];
  linksFound: LinkCheckResult[];
  summary: string;
}

const TRACKING_EXACT = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "gbraid",
  "wbraid",
  "igshid",
  "mc_cid",
  "mc_eid",
  "msclkid",
  "yclid",
  "ref",
  "ref_src",
  "ref_url",
  "si",
  "spm",
  "mkt_tok",
  "_hsenc",
  "_hsmi",
  "vero_id",
]);

const SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "ow.ly",
  "is.gd",
  "shorturl.at",
  "rebrand.ly",
];

const KNOWN_BRANDS: Array<[string, string]> = [
  ["paypal", "paypal.com"],
  ["google", "google.com"],
  ["apple", "apple.com"],
  ["amazon", "amazon.com"],
  ["microsoft", "microsoft.com"],
  ["maybank2u", "maybank2u.com.my"],
  ["cimbclicks", "cimbclicks.com.my"],
  ["whatsapp", "whatsapp.com"],
  ["telegram", "telegram.org"],
  ["instagram", "instagram.com"],
  ["facebook", "facebook.com"],
  ["netflix", "netflix.com"],
  ["shopee", "shopee.com"],
  ["lazada", "lazada.com"],
  ["grab", "grab.com"],
];

function escalate(current: VerdictStatus, next: VerdictStatus): VerdictStatus {
  if (current === "suspicious" || next === "suspicious") return "suspicious";
  if (current === "careful" || next === "careful") return "careful";
  return "safe";
}

function foldConfusables(value: string): string {
  return value
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

export function fallbackAnalyzeLink(rawInput: string): LinkCheckResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Please enter a link to check.");
  }

  const candidate = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("That does not look like a valid web address.");
  }

  const host = parsed.hostname;
  let verdict: VerdictStatus = "safe";
  const reasons: string[] = [];
  let lookalike: LookalikeFinding | null = null;

  if (parsed.username || parsed.password) {
    verdict = escalate(verdict, "suspicious");
    reasons.push("Contains '@' in the address, a common trick to disguise the real destination.");
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    verdict = escalate(verdict, "suspicious");
    reasons.push("Points directly to a raw IP number instead of a named website.");
  }

  const folded = foldConfusables(host);
  for (const [brand, official] of KNOWN_BRANDS) {
    if (host === official || host.endsWith(`.${official}`)) continue;
    if (folded.includes(brand) && !host.toLowerCase().includes(brand)) {
      const idx = host.search(/[1035]/);
      if (idx >= 0) {
        const ch = host[idx];
        const explanation =
          ch === "1"
            ? "Uses the number 1 instead of the lowercase letter l to copy a trusted website."
            : ch === "0"
              ? "Uses the number 0 instead of the letter o to copy a trusted website."
              : "Uses lookalike characters to copy a trusted website.";
        lookalike = {
          host,
          suspiciousChar: ch,
          highlightIndex: idx,
          looksLikeDomain: official,
          explanation,
        };
        verdict = escalate(verdict, "suspicious");
        reasons.push(`Lookalike domain spotted (${official}). ${explanation}`);
        break;
      }
    }
  }

  if (parsed.protocol === "http:") {
    verdict = escalate(verdict, "careful");
    reasons.push("Uses unencrypted HTTP instead of HTTPS.");
  }

  if (SHORTENERS.some((s) => host === s || host.endsWith(`.${s}`))) {
    verdict = escalate(verdict, "careful");
    reasons.push("Shortened link hides where it really goes.");
  }

  const removedParams: string[] = [];
  const cleanUrl = new URL(parsed.toString());
  const keys = Array.from(cleanUrl.searchParams.keys());
  for (const key of keys) {
    const lower = key.toLowerCase();
    if (lower.startsWith("utm_") || TRACKING_EXACT.has(lower)) {
      cleanUrl.searchParams.delete(key);
      if (!removedParams.includes(key)) removedParams.push(key);
    }
  }

  if (removedParams.length > 0) {
    reasons.push(
      `Removed ${removedParams.length} tracking ${removedParams.length === 1 ? "tag" : "tags"} (${removedParams.join(", ")}).`
    );
  }

  if (reasons.length === 0) {
    reasons.push("No obvious lookalike characters, trackers, or risky tricks found offline.");
  }

  return {
    normalizedUrl: parsed.toString(),
    cleanedUrl: cleanUrl.toString(),
    host,
    removedParams,
    verdict,
    reasons,
    lookalike,
  };
}

export function fallbackAnalyzeHeaders(rawHeaders: string): HeaderCheckResult {
  const trimmed = rawHeaders.trim();
  if (!trimmed) {
    throw new Error("Please paste raw email headers to check.");
  }

  const getHeader = (name: string) => {
    const regex = new RegExp(`^${name}:\\s*(.+)$`, "im");
    return trimmed.match(regex)?.[1]?.trim() ?? "";
  };

  const extractDomain = (val: string) => {
    const m = val.match(/@([a-z0-9.-]+)/i);
    return m ? m[1].toLowerCase() : "";
  };

  const fromDomain = extractDomain(getHeader("From"));
  const replyToDomain = extractDomain(getHeader("Reply-To")) || null;
  const auth = getHeader("Authentication-Results").toLowerCase();
  const replyToMismatch = Boolean(fromDomain && replyToDomain && fromDomain !== replyToDomain);

  const parseAuth = (k: string): "pass" | "fail" | "missing" | "careful" => {
    const m = auth.match(new RegExp(`${k}=([a-z]+)`));
    if (!m) return "missing";
    if (m[1] === "pass") return "pass";
    if (m[1] === "fail" || m[1] === "softfail") return "fail";
    if (m[1] === "none" || m[1] === "neutral") return "missing";
    return "careful";
  };

  const spfStatus = parseAuth("spf");
  const dkimStatus = parseAuth("dkim");
  const dmarcStatus = parseAuth("dmarc");

  const checks: HeaderCheckItem[] = [];
  if (replyToMismatch) {
    checks.push({
      title: "Reply-To mismatch",
      detail: `Replies go to ${replyToDomain} instead of ${fromDomain}`,
      status: "careful",
    });
  } else if (fromDomain) {
    checks.push({
      title: "Sender address",
      detail: `From ${fromDomain}`,
      status: "pass",
    });
  }

  checks.push({
    title: "SPF check",
    detail:
      spfStatus === "pass"
        ? "Sending server matched the sender domain"
        : spfStatus === "fail"
          ? "Sending server is not authorized for this domain"
          : "No SPF verification record found in these headers",
    status: spfStatus,
  });

  checks.push({
    title: "DKIM signature",
    detail:
      dkimStatus === "pass"
        ? "Email carries a valid sender signature"
        : dkimStatus === "fail"
          ? "Sender signature failed verification"
          : "No sender signature found",
    status: dkimStatus,
  });

  const verdict: VerdictStatus =
    spfStatus === "fail" || dkimStatus === "fail" || dmarcStatus === "fail"
      ? "suspicious"
      : replyToMismatch || spfStatus !== "pass" || dkimStatus !== "pass"
        ? "careful"
        : "safe";

  const summary =
    verdict === "suspicious"
      ? "Authentication failed. This email may be spoofed."
      : verdict === "careful"
        ? "Some checks are missing or Reply-To points elsewhere."
        : "Sender checks passed cleanly.";

  return {
    verdict,
    fromDomain,
    replyToDomain,
    spfStatus,
    dkimStatus,
    dmarcStatus,
    replyToMismatch,
    checks,
    summary,
  };
}

export function fallbackAnalyzeMessage(rawText: string): MessageCheckResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Please paste a message to check.");
  }

  const lower = trimmed.toLowerCase();
  let verdict: VerdictStatus = "safe";
  const signals: MessageSignal[] = [];

  if (/(otp|tac|verification code|6-digit code|security code|pin number|cvv)/i.test(lower)) {
    verdict = escalate(verdict, "suspicious");
    signals.push({
      label: "Asks for a secret code",
      detail: "Real banks and support teams never ask you to share an OTP, TAC, or PIN.",
      severity: "suspicious",
    });
  }

  if (/(\.apk|install this app|download the app|anydesk|teamviewer|screen share)/i.test(lower)) {
    verdict = escalate(verdict, "suspicious");
    signals.push({
      label: "Pushes an app install or remote access",
      detail: "Scammers use APK files and screen-sharing apps to take over phones.",
      severity: "suspicious",
    });
  }

  if (/(act now|urgent|immediately|within 24 hours|account suspended|account locked|final notice)/i.test(lower)) {
    verdict = escalate(verdict, "careful");
    signals.push({
      label: "Uses urgency or fear",
      detail: "Scam texts rush you so you tap before double-checking.",
      severity: "careful",
    });
  }

  if (/(unclaimed parcel|delivery failed|customs fee|verify your account|won a prize|bank account)/i.test(lower)) {
    verdict = escalate(verdict, "careful");
    signals.push({
      label: "Common scam lure phrase",
      detail: "Matches typical fake parcel, prize, or bank verification texts.",
      severity: "careful",
    });
  }

  const linksFound: LinkCheckResult[] = [];
  const urlTokens = trimmed.match(/https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9-]+\.[a-z]{2,}\/[^\s]+/gi) ?? [];
  for (const token of urlTokens) {
    const cleaned = token.replace(/[),.!?'"]+$/, "");
    try {
      const linkRes = fallbackAnalyzeLink(cleaned);
      verdict = escalate(verdict, linkRes.verdict);
      if (linkRes.verdict !== "safe") {
        signals.push({
          label: `Risky link inside message (${linkRes.host})`,
          detail: linkRes.reasons[0] ?? "Inspect this link carefully before tapping.",
          severity: linkRes.verdict,
        });
      }
      linksFound.push(linkRes);
    } catch {
      // ignore unparseable token
    }
  }

  const summary =
    verdict === "suspicious"
      ? "Strong scam warning signs found. Do not reply or tap any links."
      : verdict === "careful"
        ? "Some warning signs found. Verify with the official app or bank first."
        : "No common scam patterns spotted offline. Still stay cautious with strangers.";

  return { verdict, signals, linksFound, summary };
}
