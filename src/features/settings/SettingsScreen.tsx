import { ChevronRight, ExternalLink } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "../../components/ui";
import {
  canUseAppLockNative,
  openExternalUrl,
  requestBiometricAuthNative,
  type AppSettings,
} from "../../lib/tauri";
import type { ThemeMode } from "../../lib/theme";
import type { TrustPageId } from "../../types/navigation";

interface SettingsScreenProps {
  settings: AppSettings;
  historyCount: number;
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onClearHistory: () => void;
  onResetAllData: () => void;
  onReplayTour: () => void;
  onOpenTrustPage: (pageId: TrustPageId) => void;
}

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string }> = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

interface InlineToggleRowProps {
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function InlineToggleRow({ title, subtitle, checked, onChange }: InlineToggleRowProps) {
  return (
    <div className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <div className="text-[14.5px] font-semibold leading-snug">{title}</div>
        {subtitle && (
          <div className="mt-0.5 text-xs leading-snug" style={{ color: "var(--pg-text-muted)" }}>
            {subtitle}
          </div>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full p-[3px] transition-colors"
        style={{
          backgroundColor: checked ? "var(--pg-accent)" : "var(--pg-switch-off)",
        }}
      >
        <span
          className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsScreen({
  settings,
  historyCount,
  onUpdateSetting,
  onClearHistory,
  onResetAllData,
  onReplayTour,
  onOpenTrustPage,
}: SettingsScreenProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleToggleAppLock = async (next: boolean) => {
    if (!next) {
      onUpdateSetting("app_lock", false);
      return;
    }
    if (!canUseAppLockNative()) {
      showNotice("Set a phone PIN, pattern, or fingerprint in Android Settings first.");
      return;
    }
    const auth = await requestBiometricAuthNative("Confirm to turn on PocketGuard App lock");
    if (auth.ok) {
      onUpdateSetting("app_lock", true);
      showNotice("App lock turned on.");
    } else if (auth.error) {
      showNotice(auth.error);
    }
  };

  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-5 px-5">
      <h1 className="text-[26px] font-bold tracking-tight">Settings</h1>

      {notice && (
        <div
          className="rounded-2xl px-3.5 py-2.5 text-xs font-medium"
          style={{ backgroundColor: "var(--pg-accent-soft)", color: "var(--pg-accent-text)" }}
        >
          {notice}
        </div>
      )}

      <section className="space-y-2">
        <h2
          className="px-1 text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          SECURITY & PRIVACY
        </h2>
        <div className="pg-card divide-y overflow-hidden" style={{ borderColor: "var(--pg-border)" }}>
          <div style={{ borderColor: "var(--pg-border)" }}>
            <InlineToggleRow
              title="App lock"
              subtitle="Require fingerprint, face, or phone PIN on open"
              checked={settings.app_lock}
              onChange={(v) => void handleToggleAppLock(v)}
            />
          </div>
          <div style={{ borderColor: "var(--pg-border)" }}>
            <InlineToggleRow
              title="Auto-clear clipboard"
              subtitle="Wipes copied passwords or links after 60 seconds"
              checked={settings.clipboard_auto_clear}
              onChange={(v) => onUpdateSetting("clipboard_auto_clear", v)}
            />
          </div>
          <div style={{ borderColor: "var(--pg-border)" }}>
            <InlineToggleRow
              title="Hide app preview & screenshots"
              subtitle="Blurs PocketGuard in Recent Apps and blocks captures"
              checked={settings.screen_privacy}
              onChange={(v) => onUpdateSetting("screen_privacy", v)}
            />
          </div>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="flex min-h-[58px] w-full items-center justify-between px-4 py-3 text-left transition-opacity active:opacity-75"
            style={{ borderColor: "var(--pg-border)" }}
          >
            <div>
              <div className="text-[14.5px] font-semibold">Clear check history</div>
              <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                {historyCount === 0
                  ? "No saved checks on this phone"
                  : `${historyCount} saved ${historyCount === 1 ? "check" : "checks"} stored locally`}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-opacity active:opacity-75"
            style={{ borderColor: "var(--pg-border)" }}
          >
            <div>
              <div className="text-[14.5px] font-semibold" style={{ color: "var(--pg-suspicious-fg)" }}>
                Reset all local data
              </div>
              <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Clears history, checklist progress, and toggles
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <h2
            className="text-[11px] font-semibold tracking-wider"
            style={{ color: "var(--pg-text-secondary)" }}
          >
            OPTIONAL ONLINE CHECK
          </h2>
          <span
            className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
            style={{
              backgroundColor: "var(--pg-careful-bg)",
              color: "var(--pg-careful-fg)",
            }}
          >
            Off by default
          </span>
        </div>

        <div className="pg-card overflow-hidden">
          <InlineToggleRow
            title="Password breach check"
            subtitle="Sends 5 scrambled hash chars only, never your password"
            checked={settings.online_breach_check}
            onChange={(v) => onUpdateSetting("online_breach_check", v)}
          />
        </div>
        <p className="px-1 text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
          All other 17 tools run 100% offline with zero network calls.
        </p>
      </section>

      <section className="space-y-2">
        <h2
          className="px-1 text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          PREFERENCES
        </h2>
        <div className="pg-card divide-y overflow-hidden" style={{ borderColor: "var(--pg-border)" }}>
          <div
            className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3"
            style={{ borderColor: "var(--pg-border)" }}
          >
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
          </div>

          <div style={{ borderColor: "var(--pg-border)" }}>
            <InlineToggleRow
              title="Haptic feedback"
              subtitle="Subtle vibration taps on navigation and actions"
              checked={settings.haptics_enabled}
              onChange={(v) => onUpdateSetting("haptics_enabled", v)}
            />
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2
          className="px-1 text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          ABOUT & TRUST
        </h2>

        <div className="pg-card divide-y overflow-hidden" style={{ borderColor: "var(--pg-border)" }}>
          {(
            [
              {
                id: "privacy-receipt",
                title: "Permissions & data on this phone",
                sub: "Live privacy receipt of permissions and storage",
              },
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
                id: "open-source",
                title: "Open-source credits",
                sub: "Libraries, icons, and licenses used",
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
              className="flex min-h-[58px] w-full items-center justify-between px-4 py-3 text-left transition-opacity active:opacity-75"
              style={{ borderColor: "var(--pg-border)" }}
            >
              <div className="min-w-0 pr-2">
                <div className="text-[14.5px] font-semibold">{item.title}</div>
                <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                  {item.sub}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
            </button>
          ))}

          <button
            type="button"
            onClick={onReplayTour}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-opacity active:opacity-75"
            style={{ borderColor: "var(--pg-border)" }}
          >
            <span className="text-[14.5px] font-semibold">Replay welcome tour</span>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
          </button>

          <button
            type="button"
            onClick={() => void openExternalUrl("https://github.com/Nadzz677/PocketGuard")}
            className="flex min-h-[58px] w-full items-center justify-between px-4 py-3 text-left transition-opacity active:opacity-75"
            style={{ borderColor: "var(--pg-border)" }}
          >
            <div>
              <div className="text-[14.5px] font-semibold">Source code & feedback</div>
              <div className="text-xs" style={{ color: "var(--pg-accent)" }}>
                github.com/Nadzz677/PocketGuard
              </div>
            </div>
            <ExternalLink
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--pg-accent)" }}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      <p className="pt-1 text-center text-xs" style={{ color: "var(--pg-text-muted)" }}>
        PocketGuard v1.0.0 · Free & ad-free · Local-first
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
          showNotice("Check history cleared.");
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all local data?"
        message="This clears check history, resets your account checklist, and restores default settings on this phone."
        cancelLabel="Cancel"
        confirmLabel="Reset"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetAllData();
          setConfirmResetOpen(false);
          showNotice("All local PocketGuard data reset.");
        }}
      />
    </div>
  );
}
