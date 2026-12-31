import { useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw, Smartphone } from "lucide-react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import {
  getSystemUpdatesNative,
  openAndroidSettingsNative,
  type SystemUpdatesReport,
} from "../../lib/tauri";

interface SystemUpdatesViewProps {
  onBack: () => void;
}

function splitVersionParts(raw: string): { main: string; build?: string } {
  const match = raw.match(/^([^\s(]+)\s*\(([^)]+)\)$/);
  if (!match) {
    return { main: raw };
  }
  return { main: match[1], build: match[2] };
}

export function SystemUpdatesView({ onBack }: SystemUpdatesViewProps) {
  const [report, setReport] = useState<SystemUpdatesReport>(() => getSystemUpdatesNative());

  const handleRefresh = () => {
    setReport(getSystemUpdatesNative());
  };

  const patchUpToDate = report.patchAgeMonths >= 0 && report.patchAgeMonths <= 3;
  const androidModern = report.sdkInt >= 33;
  const gmsParts = splitVersionParts(report.playServicesVersion);

  const rows = [
    {
      id: "android-os",
      title: "Android OS version",
      value: `Android ${report.androidRelease}`,
      subValue: undefined as string | undefined,
      ok: androidModern,
      detail: androidModern
        ? "Running a modern Android release with active built-in security protections."
        : "Older Android version detected. Check if a newer Android update is available for your phone.",
    },
    {
      id: "security-patch",
      title: "Android security patch",
      value: report.securityPatch,
      subValue: undefined as string | undefined,
      ok: patchUpToDate,
      detail:
        report.patchAgeMonths >= 0
          ? patchUpToDate
            ? `About ${report.patchAgeMonths} ${report.patchAgeMonths === 1 ? "month" : "months"} old. Looks current.`
            : `About ${report.patchAgeMonths} months old. Check System updates for newer security fixes.`
          : "Patch date could not be parsed automatically.",
    },
    {
      id: "play-services",
      title: "Google Play services",
      value: gmsParts.main,
      subValue: gmsParts.build ? `Build ${gmsParts.build}` : undefined,
      ok: report.playServicesVersion !== "Not detected",
      detail: "Powers Google Play Protect malware scanning and security system updates.",
    },
    {
      id: "webview",
      title: "In-app browser engine (WebView)",
      value: report.webViewVersion,
      subValue: undefined as string | undefined,
      ok: report.webViewVersion !== "Not detected",
      detail:
        "Keeps web pages opened inside apps safe from browser security flaws. Keep updated via Google Play.",
    },
  ];

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar
        title="System updates"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh system updates"
            className="pg-card flex h-11 w-11 items-center justify-center rounded-full"
          >
            <RefreshCw size={18} strokeWidth={1.85} />
          </button>
        }
      />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Android and security updates fix holes scammers use to break in. This checks if your OS version, security patch, Google Play services, and WebView look current." />

        <Card className="flex items-center gap-3.5">
          <Smartphone
            size={24}
            strokeWidth={2}
            className="shrink-0"
            style={{ color: "var(--pg-accent)" }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-bold tracking-tight">{report.deviceName}</div>
            <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Android {report.androidRelease} · Patch {report.securityPatch}
            </div>
          </div>
        </Card>

        <div className="space-y-2.5">
          {rows.map((row) => (
            <Card key={row.id} className="space-y-2">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 shrink-0"
                  style={{
                    color: row.ok ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
                  }}
                >
                  {row.ok ? (
                    <CheckCircle2 size={20} strokeWidth={2.05} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={20} strokeWidth={2.05} aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold leading-snug">{row.title}</span>
                    <span
                      className="shrink-0 text-[11px] font-semibold"
                      style={{
                        color: row.ok ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
                      }}
                    >
                      {row.ok ? "Current" : "Review"}
                    </span>
                  </div>

                  <div
                    className="mt-1 break-all font-mono text-[15px] font-bold leading-snug tracking-tight"
                    style={{ color: "var(--pg-accent)" }}
                  >
                    {row.value}
                  </div>

                  {row.subValue && (
                    <div
                      className="mt-0.5 font-mono text-[11px]"
                      style={{ color: "var(--pg-text-muted)" }}
                    >
                      {row.subValue}
                    </div>
                  )}

                  <p
                    className="mt-1.5 text-xs leading-relaxed"
                    style={{ color: "var(--pg-text-muted)" }}
                  >
                    {row.detail}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openAndroidSettingsNative("system_update")}
          className="pg-btn-primary w-full gap-2"
        >
          Check Android system updates
          <ExternalLink size={16} strokeWidth={1.85} />
        </button>
      </div>
    </div>
  );
}
