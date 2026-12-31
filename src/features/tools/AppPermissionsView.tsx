import { useMemo, useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar } from "../../components/ui";
import {
  getAppPermissionsNative,
  openAndroidSettingsNative,
  type AppPermissionsReport,
} from "../../lib/tauri";

interface AppPermissionsViewProps {
  onBack: () => void;
}

type PermFilter = "all" | "camera" | "mic" | "location" | "contacts" | "sms";

const PERM_LABELS: Record<string, string> = {
  camera: "Camera",
  mic: "Mic",
  location: "Location",
  contacts: "Contacts",
  sms: "SMS",
  calls: "Calls",
};

export function AppPermissionsView({ onBack }: AppPermissionsViewProps) {
  const [report, setReport] = useState<AppPermissionsReport>(() => getAppPermissionsNative());
  const [filter, setFilter] = useState<PermFilter>("all");
  const [showSystemApps, setShowSystemApps] = useState(false);

  const visibleApps = useMemo(() => {
    return report.apps.filter((app) => {
      if (!showSystemApps && app.isSystem) return false;
      if (filter === "all") return true;
      return app.permissions.includes(filter);
    });
  }, [report.apps, filter, showSystemApps]);

  const handleRefresh = () => {
    setReport(getAppPermissionsNative());
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar
        title="App permissions"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh app permissions"
            className="pg-card flex h-11 w-11 items-center justify-center rounded-full"
          >
            <RefreshCw size={18} strokeWidth={1.75} />
          </button>
        }
      />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Some apps ask for access they do not really need, like a flashlight wanting your location. This lists launcher apps with granted access so you can turn off extras." />

        <div className="pg-no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "camera", label: "Camera" },
              { id: "mic", label: "Mic" },
              { id: "location", label: "Location" },
              { id: "contacts", label: "Contacts" },
              { id: "sms", label: "SMS" },
            ] as const
          ).map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className="min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                  color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  border: active ? "none" : "1px solid var(--pg-border)",
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <ToggleRow
          title="Include built-in system apps"
          subtitle={`Scanned ${report.totalScanned} installed launcher apps locally.`}
          checked={showSystemApps}
          onChange={setShowSystemApps}
        />

        {visibleApps.length === 0 ? (
          <Card className="flex items-center gap-3 py-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <ShieldCheck size={20} strokeWidth={1.75} />
            </div>
            <div>
              <div className="text-sm font-semibold">No matching apps found</div>
              <p className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                No visible apps hold this sensitive permission right now.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {visibleApps.map((app) => (
              <Card key={app.packageName} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{app.appName}</div>
                    <div className="truncate text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                      {app.packageName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAndroidSettingsNative("app_details", app.packageName)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-transform active:scale-95"
                    style={{
                      borderColor: "var(--pg-border)",
                      color: "var(--pg-accent)",
                    }}
                  >
                    Manage
                    <ExternalLink size={12} strokeWidth={1.75} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {app.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor:
                          perm === "sms" || perm === "calls"
                            ? "var(--pg-suspicious-bg)"
                            : "var(--pg-careful-bg)",
                        color:
                          perm === "sms" || perm === "calls"
                            ? "var(--pg-suspicious-fg)"
                            : "var(--pg-careful-fg)",
                      }}
                    >
                      {PERM_LABELS[perm] ?? perm}
                    </span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
