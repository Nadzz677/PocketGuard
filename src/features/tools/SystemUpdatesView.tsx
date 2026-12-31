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

export function SystemUpdatesView({ onBack }: SystemUpdatesViewProps) {
  const [report, setReport] = useState<SystemUpdatesReport>(() => getSystemUpdatesNative());

  const handleRefresh = () => {
    setReport(getSystemUpdatesNative());
  };

  const patchUpToDate = report.patchAgeMonths >= 0 && report.patchAgeMonths <= 3;
  const androidModern = report.sdkInt >= 33; // Android 13+

  const rows = [
    {
      id: "android-os",
      title: "Android OS version",
      value: `Android ${report.androidRelease}`,
      ok: androidModern,
      detail: androidModern
        ? "Running a modern Android release with active built-in security protections."
        : "Older Android version detected. Check if a newer Android update is available for your phone.",
    },
    {
      id: "security-patch",
      title: "Android security patch",
      value: report.securityPatch,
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
      value: report.playServicesVersion,
      ok: report.playServicesVersion !== "Not detected",
      detail: "Powers Google Play Protect malware scanning and security system updates.",
    },
    {
      id: "webview",
      title: "In-app browser engine (WebView)",
      value: report.webViewVersion,
      ok: report.webViewVersion !== "Not detected",
      detail: "Keeps web pages opened inside apps safe from browser security flaws. Keep updated via Google Play.",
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
            <RefreshCw size={18} strokeWidth={1.75} />
          </button>
        }
      />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Android and security updates fix holes scammers use to break in. This checks if your OS version, security patch, Google Play services, and WebView look current." />

        <Card className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: "var(--pg-accent-soft)",
              color: "var(--pg-accent)",
            }}
          >
            <Smartphone size={22} strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{report.deviceName}</div>
            <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Android {report.androidRelease} · Patch {report.securityPatch}
            </div>
          </div>
        </Card>

        <div className="space-y-2.5">
          {rows.map((row) => (
            <Card key={row.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: row.ok ? "var(--pg-safe-bg)" : "var(--pg-careful-bg)",
                      color: row.ok ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
                    }}
                  >
                    {row.ok ? (
                      <CheckCircle2 size={15} strokeWidth={1.75} />
                    ) : (
                      <AlertTriangle size={15} strokeWidth={1.75} />
                    )}
                  </span>
                  <span className="text-sm font-semibold">{row.title}</span>
                </div>
                <span className="font-mono text-xs font-semibold" style={{ color: "var(--pg-accent)" }}>
                  {row.value}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                {row.detail}
              </p>
            </Card>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openAndroidSettingsNative("system_update")}
          className="pg-btn-primary inline-flex w-full items-center justify-center gap-2"
        >
          Check Android system updates
          <ExternalLink size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
