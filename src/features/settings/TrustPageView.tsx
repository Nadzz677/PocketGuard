import {
  Check,
  CloudOff,
  ExternalLink,
  EyeOff,
  FileCheck2,
  KeyRound,
  Link2,
  Lock,
  ShieldAlert,
  UserX,
  X,
} from "lucide-react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import { openExternalUrl } from "../../lib/tauri";
import type { TrustPageId } from "../../types/navigation";

interface TrustPageViewProps {
  pageId: TrustPageId;
  onBack: () => void;
}

const TITLES: Record<TrustPageId, string> = {
  "privacy-policy": "Privacy policy",
  "what-we-do": "What we do & don't",
  "how-checks-work": "How checks work",
  terms: "Terms & conditions",
};

export function TrustPageView({ pageId, onBack }: TrustPageViewProps) {
  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title={TITLES[pageId]} onBack={onBack} />

      <div className="space-y-3.5 px-5 pt-2">
        {pageId === "privacy-policy" && (
          <>
            <ExplainerBox text="PocketGuard is built so you do not have to trust our servers, because there are none. Your links, photos, and passwords stay right on your phone." />

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { title: "No tracking", sub: "Zero analytics or ad SDKs", icon: EyeOff, accent: "#0F766E" },
                { title: "No cloud server", sub: "No backend saves your data", icon: CloudOff, accent: "#4338CA" },
                { title: "No account", sub: "Open and use right away", icon: UserX, accent: "#15803D" },
                { title: "Local passwords", sub: "Generated strictly offline", icon: Lock, accent: "#0369A1" },
              ].map(({ title, sub, icon: Icon, accent }) => (
                <Card key={title} padding="sm" className="space-y-2">
                  <span
                    className="pg-icon-box !h-9 !w-9 !rounded-[10px]"
                    style={{
                      color: accent,
                      backgroundColor: `color-mix(in srgb, ${accent} 13%, transparent)`,
                    }}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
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
                  Only if you switch online checks on:
                </div>
                {[
                  { label: "URL lookup", detail: "Website domain only" },
                  { label: "File hash", detail: "SHA-256 code only, never files" },
                  { label: "Breach check", detail: "First 5 scrambled chars only" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{row.label}</span>
                    <span style={{ color: "var(--pg-text-muted)" }}>{row.detail}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-1">
              <div className="text-sm font-semibold">Saved on this phone</div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                Check history, account checklist progress, and your theme or toggle choices stay
                strictly in local app storage.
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
                { title: "Guides calm recovery steps", sub: "Practical playbook if you tapped a scam" },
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
                { title: "Does not upload your files or photos", sub: "Even optional checks never send raw files" },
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
                accent: "#15803D",
              },
              {
                title: "Links, lookalikes & messages",
                body: "Compares text against offline rules for tracking tags, fake lookalike characters, and common scam phrases.",
                icon: Link2,
                accent: "#0F766E",
              },
              {
                title: "Files, hashes & photo metadata",
                body: "Reads file type, SHA-256 fingerprint, APK permissions, and GPS tags directly in local memory.",
                icon: FileCheck2,
                accent: "#0369A1",
              },
              {
                title: "Optional online checks (opt-in)",
                body: "Off by default. If turned on, only the minimum info is checked online: domain, SHA-256 hash, or 5-char breach prefix.",
                icon: ShieldAlert,
                accent: "#B45309",
              },
            ].map(({ title, body, icon: Icon, accent }) => (
              <Card key={title} className="flex items-start gap-3">
                <span
                  className="pg-icon-box"
                  style={{
                    color: accent,
                    backgroundColor: `color-mix(in srgb, ${accent} 13%, transparent)`,
                  }}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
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
                title: "Optional online lookups",
                body: "If you switch on online checks, requests go directly to the lookup service over HTTPS. They stay off unless you enable them.",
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
                Last updated: December 2026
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
