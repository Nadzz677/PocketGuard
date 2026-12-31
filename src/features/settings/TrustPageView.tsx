import {
  Check,
  CloudOff,
  Code2,
  ExternalLink,
  EyeOff,
  FileCheck2,
  KeyRound,
  Link2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserX,
  X,
} from "lucide-react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import { openExternalUrl } from "../../lib/tauri";
import type { TrustPageId } from "../../types/navigation";

interface TrustPageViewProps {
  pageId: TrustPageId;
  historyCount?: number;
  onlineBreachEnabled?: boolean;
  onBack: () => void;
}

const TITLES: Record<TrustPageId, string> = {
  "privacy-receipt": "Permissions & data",
  "privacy-policy": "Privacy policy",
  "what-we-do": "What we do & don't",
  "how-checks-work": "How checks work",
  "open-source": "Open-source credits",
  terms: "Terms & conditions",
};

export function TrustPageView({
  pageId,
  historyCount = 0,
  onlineBreachEnabled = false,
  onBack,
}: TrustPageViewProps) {
  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title={TITLES[pageId]} onBack={onBack} />

      <div className="space-y-3.5 px-5 pt-2">
        {pageId === "privacy-receipt" && (
          <>
            <ExplainerBox text="A transparent live summary of the minimal Android permissions PocketGuard uses and the data stored locally on this phone." />

            <Card className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={20} strokeWidth={2} style={{ color: "var(--pg-safe-fg)" }} />
                  <span className="text-sm font-bold">Live local status</span>
                </div>
                <VerdictPill status="safe" compact />
              </div>

              <div className="space-y-2 border-t pt-2.5 text-xs" style={{ borderColor: "var(--pg-border)" }}>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--pg-text-muted)" }}>Saved checks on device</span>
                  <span className="font-semibold">{historyCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--pg-text-muted)" }}>Optional online checks active</span>
                  <span className="font-semibold">{onlineBreachEnabled ? "1 (Breach check)" : "0 (100% offline)"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--pg-text-muted)" }}>Analytics & ad SDKs</span>
                  <span className="font-semibold" style={{ color: "var(--pg-safe-fg)" }}>
                    None (0)
                  </span>
                </div>
              </div>
            </Card>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              ANDROID PERMISSIONS REQUESTED
            </div>

            <Card className="divide-y !py-1" style={{ borderColor: "var(--pg-border)" }}>
              {[
                {
                  name: "Network state",
                  why: "Read-only Wi-Fi, VPN, and Private DNS status on Device checkup.",
                },
                {
                  name: "Camera (only when scanning QR)",
                  why: "Asked only when you tap the Scan QR button, never in the background.",
                },
                {
                  name: "Internet (opt-in only)",
                  why: "Used only if you turn on Password breach check.",
                },
              ].map((perm) => (
                <div key={perm.name} className="py-3" style={{ borderColor: "var(--pg-border)" }}>
                  <div className="text-[13.5px] font-semibold">{perm.name}</div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
                    {perm.why}
                  </div>
                </div>
              ))}
            </Card>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-safe-fg)" }}
            >
              PERMISSIONS WE NEVER ASK FOR
            </div>

            <Card className="flex flex-wrap gap-2">
              {["Location (GPS)", "Contacts", "SMS", "Call logs", "Microphone", "All-files access"].map(
                (item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: "var(--pg-surface-muted)",
                      color: "var(--pg-text-secondary)",
                    }}
                  >
                    <Check size={12} strokeWidth={2.4} style={{ color: "var(--pg-safe-fg)" }} />
                    No {item}
                  </span>
                )
              )}
            </Card>
          </>
        )}

        {pageId === "privacy-policy" && (
          <>
            <ExplainerBox text="PocketGuard is built so you do not have to trust our servers, because there are none. Your links, photos, and passwords stay right on your phone." />

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { title: "No tracking", sub: "Zero analytics or ad SDKs", icon: EyeOff, accent: "#0D9488" },
                { title: "No cloud server", sub: "No backend saves your data", icon: CloudOff, accent: "#6366F1" },
                { title: "No account", sub: "Open and use right away", icon: UserX, accent: "#16A34A" },
                { title: "Local passwords", sub: "Generated strictly offline", icon: Lock, accent: "#0284C7" },
              ].map(({ title, sub, icon: Icon, accent }) => (
                <Card key={title} padding="sm" className="space-y-2">
                  <span className="flex h-7 w-7 items-center justify-start" style={{ color: accent }}>
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2.05} aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold">{title}</div>
                    <div className="mt-0.5 text-[11.5px] leading-snug" style={{ color: "var(--pg-text-muted)" }}>
                      {sub}
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              WHAT LEAVES YOUR PHONE?
            </div>

            <Card className="space-y-3">
              <div>
                <VerdictPill status="safe" label="By default: Nothing" />
              </div>

              <div className="space-y-2 border-t pt-2.5 text-xs" style={{ borderColor: "var(--pg-border)" }}>
                <div className="font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                  Only if you switch Password breach check on:
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Breach check</span>
                  <span style={{ color: "var(--pg-text-muted)" }}>First 5 scrambled chars only</span>
                </div>
              </div>
            </Card>

            <Card className="space-y-1">
              <div className="text-sm font-semibold">Saved on this phone</div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                Check history, account checklist progress, and your theme or toggle choices stay
                strictly in local SQLite storage inside this app.
              </p>
            </Card>
          </>
        )}

        {pageId === "what-we-do" && (
          <>
            <ExplainerBox text="PocketGuard is a quiet helper that helps you pause and check before you tap. Here is an honest list of what it covers and what it does not." />

            <div
              className="text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-safe-fg)" }}
            >
              WHAT POCKETGUARD DOES
            </div>

            <Card className="divide-y !py-1" style={{ borderColor: "var(--pg-border)" }}>
              {[
                { title: "Previews links & QR safely", sub: "Never opens a scanned link automatically" },
                { title: "Inspects files & photo metadata", sub: "Checks APKs and strips GPS on-device" },
                { title: "Generates passwords locally", sub: "Uses Android secure random generator offline" },
                { title: "Cleans & hides private details", sub: "Strips trackers, redacts text, watermarks IDs" },
                { title: "Guides calm recovery steps", sub: "Practical 8-scenario playbook if you tapped a scam" },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex items-center gap-3 py-3"
                  style={{ borderColor: "var(--pg-border)" }}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: "var(--pg-safe-bg)", color: "var(--pg-safe-fg)" }}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold">{row.title}</div>
                    <div className="text-[11.5px]" style={{ color: "var(--pg-text-muted)" }}>
                      {row.sub}
                    </div>
                  </div>
                </div>
              ))}
            </Card>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-suspicious-fg)" }}
            >
              WHAT POCKETGUARD DOES NOT DO
            </div>

            <Card className="divide-y !py-1" style={{ borderColor: "var(--pg-border)" }}>
              {[
                { title: "Does not track you or show ads", sub: "No analytics, telemetry, or hidden uploads" },
                { title: "Does not save data on any server", sub: "No cloud backups, accounts, or sync" },
                { title: "Does not upload your files or photos", sub: "All file and photo checks stay strictly local" },
                { title: "Does not replace OS updates", sub: "Keep Android Play Protect & patches current" },
                { title: "Does not guarantee 100% detection", sub: "Always confirm urgent requests with your bank" },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex items-center gap-3 py-3"
                  style={{ borderColor: "var(--pg-border)" }}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: "var(--pg-suspicious-bg)",
                      color: "var(--pg-suspicious-fg)",
                    }}
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold">{row.title}</div>
                    <div className="text-[11.5px]" style={{ color: "var(--pg-text-muted)" }}>
                      {row.sub}
                    </div>
                  </div>
                </div>
              ))}
            </Card>
          </>
        )}

        {pageId === "how-checks-work" && (
          <>
            <ExplainerBox text="Every built-in check runs using local math and rules stored inside the app, so it works even in Airplane mode." />

            {[
              {
                title: "Password generator (100% local)",
                body: "Uses your phone's built-in secure randomness (CSPRNG). Passwords are never saved, logged, or sent anywhere.",
                icon: KeyRound,
                accent: "#16A34A",
              },
              {
                title: "Links, lookalikes & messages",
                body: "Compares text against offline rules for redirect wrappers, tracking tags, fake lookalike characters, and common scam phrases.",
                icon: Link2,
                accent: "#0D9488",
              },
              {
                title: "Files, hashes & photo metadata",
                body: "Reads real file headers, SHA-256 fingerprints, APK permissions, and EXIF GPS tags directly in local memory.",
                icon: FileCheck2,
                accent: "#0284C7",
              },
              {
                title: "Optional breach check (opt-in)",
                body: "Off by default. If turned on, only the first 5 characters of a local SHA-1 hash are checked with padding enabled.",
                icon: ShieldAlert,
                accent: "#D97706",
              },
            ].map(({ title, body, icon: Icon, accent }) => (
              <Card key={title} className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center"
                  style={{ color: accent }}
                >
                  <Icon className="h-[22px] w-[22px]" strokeWidth={2.05} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{title}</div>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                    {body}
                  </p>
                </div>
              </Card>
            ))}

            <p className="pt-1 text-center text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Want to verify how it works? Review the source code on GitHub.
            </p>
            <button
              type="button"
              onClick={() => void openExternalUrl("https://github.com/Nadzz677/PocketGuard")}
              className="pg-btn-secondary w-full gap-2"
            >
              <span>View GitHub</span>
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}

        {pageId === "open-source" && (
          <>
            <ExplainerBox text="PocketGuard is built with audited, open-source components so anyone can inspect how every check works." />

            <Card className="divide-y !py-1" style={{ borderColor: "var(--pg-border)" }}>
              {[
                { name: "Tauri v2 & Rust", license: "MIT / Apache-2.0", role: "Secure native app shell and offline Rust engines" },
                { name: "React 19 & Tailwind CSS", license: "MIT", role: "Clean responsive mobile interface" },
                { name: "Lucide Icons", license: "ISC", role: "Consistent outline icon set" },
                { name: "SQLite (rusqlite)", license: "Public Domain / MIT", role: "Local-only check history and settings storage" },
                { name: "little_exif & zip", license: "MIT", role: "Pure-Rust EXIF stripping and safe APK inspection" },
                { name: "Have I Been Pwned API", license: "CC BY 4.0", role: "Optional opt-in k-anonymity password breach range lookup" },
              ].map((lib) => (
                <div key={lib.name} className="flex items-start gap-3 py-3" style={{ borderColor: "var(--pg-border)" }}>
                  <Code2
                    size={18}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--pg-accent)" }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold">{lib.name}</span>
                      <span className="text-[11px] font-medium" style={{ color: "var(--pg-text-muted)" }}>
                        {lib.license}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
                      {lib.role}
                    </p>
                  </div>
                </div>
              ))}
            </Card>
          </>
        )}

        {pageId === "terms" && (
          <>
            <ExplainerBox text="Plain-English terms with no sneaky legal traps. By using PocketGuard, you agree to the simple points below." />

            {[
              {
                num: 1,
                title: "Free personal tool",
                body: "PocketGuard is free, ad-free, and does not require an account to use.",
              },
              {
                num: 2,
                title: "Helper tool, not a guarantee",
                body: "Automated checks can miss brand-new scams or show occasional false warnings. Always double-check urgent messages with your bank or official source.",
              },
              {
                num: 3,
                title: "Optional online lookup",
                body: "If you switch on Password breach check, only the first 5 characters of a local hash are sent over HTTPS. It stays off unless you enable it.",
              },
              {
                num: 4,
                title: "Your device, your data",
                body: "History and checklist progress live only on your phone. Clearing app data or uninstalling removes them permanently.",
              },
              {
                num: 5,
                title: "Updates to these terms",
                body: "If future features change how data is handled, these terms and the in-app privacy summary will be updated before you use them.",
              },
            ].map((item) => (
              <Card key={item.num} padding="sm" className="flex items-start gap-3">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: "var(--pg-accent-soft)", color: "var(--pg-accent)" }}
                >
                  {item.num}
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold">{item.title}</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                    {item.body}
                  </p>
                </div>
              </Card>
            ))}

            <div
              className="rounded-2xl px-4 py-3 text-xs"
              style={{
                backgroundColor: "var(--pg-surface-muted)",
                border: "1px solid var(--pg-border)",
              }}
            >
              <div className="font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Last updated: January 2027
              </div>
              <div className="mt-0.5" style={{ color: "var(--pg-accent)" }}>
                Developer: github.com/Nadzz677
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
