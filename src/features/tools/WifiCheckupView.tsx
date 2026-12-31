import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import {
  getDeviceCheckupNative,
  openAndroidSettingsNative,
  type DeviceCheckupReport,
} from "../../lib/tauri";
import type { ToolId } from "../../types/navigation";

interface WifiCheckupViewProps {
  onBack: () => void;
  onOpenTool: (toolId: ToolId) => void;
  onReportUpdated?: (report: DeviceCheckupReport) => void;
}

export function WifiCheckupView({
  onBack,
  onOpenTool,
  onReportUpdated,
}: WifiCheckupViewProps) {
  const [report, setReport] = useState<DeviceCheckupReport>(() => getDeviceCheckupNative());

  const handleRefresh = () => {
    const fresh = getDeviceCheckupNative();
    setReport(fresh);
    onReportUpdated?.(fresh);
  };

  const handleAction = (actionTarget: string) => {
    if (actionTarget === "app_permissions") {
      onOpenTool("app-permissions");
      return;
    }
    if (actionTarget === "private_dns") {
      onOpenTool("private-dns");
      return;
    }
    openAndroidSettingsNative(actionTarget);
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar
        title="Device & Wi-Fi checkup"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh phone checkup"
            className="pg-card flex h-11 w-11 items-center justify-center rounded-full"
          >
            <RefreshCw size={18} strokeWidth={1.75} />
          </button>
        }
      />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="A quick offline health check of your phone's connection, screen lock, USB debugging, security patch, and app permissions. Nothing is sent off your phone." />

        <Card className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#0F766E] text-white">
            <span className="text-xl font-extrabold leading-none">
              {report.passedCount}/{report.totalCount}
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-white/85">Passed</span>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-sm font-bold">Phone checkup summary</div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
              {report.headline}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--pg-surface-muted)" }}
              >
                <Wifi size={12} strokeWidth={1.75} />
                {report.network.transport}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: report.network.privateDnsActive
                    ? "var(--pg-safe-bg)"
                    : "var(--pg-careful-bg)",
                  color: report.network.privateDnsActive
                    ? "var(--pg-safe-fg)"
                    : "var(--pg-careful-fg)",
                }}
              >
                <ShieldCheck size={12} strokeWidth={1.75} />
                {report.network.privateDnsActive
                  ? `Private DNS: ${report.network.privateDnsHost || "On"}`
                  : "Private DNS off"}
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-2.5">
          {report.checks.map((item) => {
            const passed = item.status === "pass";
            return (
              <Card key={item.id} className="space-y-2">
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: passed ? "var(--pg-safe-bg)" : "var(--pg-careful-bg)",
                      color: passed ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
                    }}
                  >
                    {passed ? (
                      <CheckCircle2 size={18} strokeWidth={1.75} />
                    ) : (
                      <AlertTriangle size={18} strokeWidth={1.75} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{item.title}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: passed ? "var(--pg-safe-bg)" : "var(--pg-careful-bg)",
                          color: passed ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
                        }}
                      >
                        {passed ? "Pass" : "Review"}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-xs leading-relaxed"
                      style={{ color: "var(--pg-text-secondary)" }}
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                  style={{ backgroundColor: "var(--pg-surface-muted)" }}
                >
                  <span className="text-[11.5px] leading-snug" style={{ color: "var(--pg-text-muted)" }}>
                    {item.tip}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAction(item.actionTarget)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-transform active:scale-95"
                    style={{ color: "var(--pg-accent)" }}
                  >
                    Fix
                    <ExternalLink size={12} strokeWidth={1.75} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onOpenTool("private-dns")}
          className="pg-btn-secondary w-full"
        >
          Open Private DNS guide
        </button>
      </div>
    </div>
  );
}
