import { ChevronRight, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Card, ConfirmDialog, ExplainerBox, ToggleRow } from "../../components/ui";
import { openExternalUrl, type AppSettings } from "../../lib/tauri";
import type { ThemeMode } from "../../lib/theme";
import type { TrustPageId } from "../../types/navigation";

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onClearHistory: () => void;
  onReplayTour: () => void;
  onOpenTrustPage: (pageId: TrustPageId) => void;
}

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string }> = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export function SettingsScreen({
  settings,
  onUpdateSetting,
  onClearHistory,
  onReplayTour,
  onOpenTrustPage,
}: SettingsScreenProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-5 px-5">
      <h1 className="text-[26px] font-bold tracking-tight">Settings</h1>

      <ExplainerBox
        title="Private on your phone"
        text="No ads, no tracking, no account, and no cloud servers. Everything runs offline unless you turn an online check on."
      />

      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <h2
            className="text-[11px] font-semibold tracking-wider"
            style={{ color: "var(--pg-text-secondary)" }}
          >
            ONLINE CHECKS
          </h2>
          <span
            className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
            style={{
              backgroundColor: "var(--pg-careful-bg)",
              color: "var(--pg-careful-fg)",
            }}
          >
            Optional online
          </span>
        </div>
        <p className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
          All off by default. Switch on only if you want online lookups.
        </p>

        <ToggleRow
          title="URL lookup"
          subtitle="Checks website domains online"
          checked={settings.online_url_lookup}
          onChange={(v) => onUpdateSetting("online_url_lookup", v)}
        />
        <ToggleRow
          title="File hash lookup"
          subtitle="Sends SHA-256 code only, never files"
          checked={settings.online_hash_lookup}
          onChange={(v) => onUpdateSetting("online_hash_lookup", v)}
        />
        <ToggleRow
          title="Password breach check"
          subtitle="Sends 5 scrambled chars, never your password"
          checked={settings.online_breach_check}
          onChange={(v) => onUpdateSetting("online_breach_check", v)}
        />
      </section>

      <section className="space-y-2.5">
        <h2
          className="text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          PRIVACY & STORAGE
        </h2>
        <ToggleRow
          title="Auto-clear clipboard"
          subtitle="Wipes copied text after 60 seconds"
          checked={settings.clipboard_auto_clear}
          onChange={(v) => onUpdateSetting("clipboard_auto_clear", v)}
        />
        <ToggleRow
          title="App lock"
          subtitle="Require PIN or fingerprint on open"
          checked={settings.app_lock}
          onChange={(v) => onUpdateSetting("app_lock", v)}
        />
        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="pg-card flex min-h-[60px] w-full items-center justify-between px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
        >
          <div>
            <div className="text-[14.5px] font-semibold">Clear check history</div>
            <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
              {clearedNotice ? "Check history cleared." : "Remove past checks from this phone"}
            </div>
          </div>
          <ChevronRight className="h-4 w-4" style={{ color: "var(--pg-text-muted)" }} />
        </button>
      </section>

      <section className="space-y-2.5">
        <h2
          className="text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          APPEARANCE
        </h2>
        <Card className="flex items-center justify-between gap-3">
          <span className="text-[14.5px] font-semibold">Theme</span>
          <div
            className="flex rounded-full p-1"
            style={{ backgroundColor: "var(--pg-surface-muted)" }}
            role="radiogroup"
            aria-label="App theme"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateSetting("theme", opt.id)}
                  className="min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? "var(--pg-pill-active-bg)" : "transparent",
                    color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="space-y-2.5">
        <h2
          className="text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          ABOUT & TRUST
        </h2>

        {(
          [
            {
              id: "privacy-policy",
              title: "Privacy policy",
              sub: "No tracking, no servers, stays on device",
            },
            {
              id: "what-we-do",
              title: "What we do & don't do",
              sub: "Honest scope and security limits",
            },
            {
              id: "how-checks-work",
              title: "How checks work",
              sub: "Offline rules & local password generator",
            },
            {
              id: "terms",
              title: "Terms & conditions",
              sub: "Plain-English terms of use",
            },
          ] as Array<{ id: TrustPageId; title: string; sub: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenTrustPage(item.id)}
            className="pg-card flex min-h-[60px] w-full items-center justify-between px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
          >
            <div>
              <div className="text-[14.5px] font-semibold">{item.title}</div>
              <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                {item.sub}
              </div>
            </div>
            <ChevronRight className="h-4 w-4" style={{ color: "var(--pg-text-muted)" }} />
          </button>
        ))}

        <button
          type="button"
          onClick={onReplayTour}
          className="pg-card flex min-h-[56px] w-full items-center justify-between px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
        >
          <span className="text-[14.5px] font-semibold">Replay welcome tour</span>
          <ChevronRight className="h-4 w-4" style={{ color: "var(--pg-text-muted)" }} />
        </button>

        <button
          type="button"
          onClick={() => void openExternalUrl("https://github.com/Nadzz677")}
          className="pg-card flex min-h-[60px] w-full items-center justify-between px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
        >
          <div>
            <div className="text-[14.5px] font-semibold">GitHub</div>
            <div className="text-xs" style={{ color: "var(--pg-accent)" }}>
              github.com/Nadzz677
            </div>
          </div>
          <ExternalLink
            className="h-4 w-4"
            style={{ color: "var(--pg-accent)" }}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </section>

      <p className="pt-2 text-center text-xs" style={{ color: "var(--pg-text-muted)" }}>
        PocketGuard v0.1.0 · Free & ad-free · Local-first
      </p>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear check history?"
        message="This removes all past checks stored on this phone."
        cancelLabel="Keep"
        confirmLabel="Clear"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearHistory();
          setConfirmClearOpen(false);
          setClearedNotice(true);
          window.setTimeout(() => setClearedNotice(false), 2400);
        }}
      />
    </div>
  );
}
