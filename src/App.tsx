import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BottomPillNav, type NavTab } from "./components/ui";
import { ExitConfirmDialog } from "./features/exit/ExitConfirmDialog";
import { HistoryScreen } from "./features/history/HistoryScreen";
import { HomeScreen } from "./features/home/HomeScreen";
import { OnboardingFlow } from "./features/onboarding/OnboardingFlow";
import { QrScannerStub } from "./features/scan/QrScannerStub";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { TrustPageView } from "./features/settings/TrustPageView";
import { AccountChecklistView } from "./features/tools/AccountChecklistView";
import { AppPermissionsView } from "./features/tools/AppPermissionsView";
import { ClipboardCleanerView } from "./features/tools/ClipboardCleanerView";
import { EmailHeaderView } from "./features/tools/EmailHeaderView";
import { EmergencyPlaybookView } from "./features/tools/EmergencyPlaybookView";
import { FileHashView } from "./features/tools/FileHashView";
import { FileInspectorView } from "./features/tools/FileInspectorView";
import { IdWatermarkView } from "./features/tools/IdWatermarkView";
import { LinkCleanerView } from "./features/tools/LinkCleanerView";
import { LookalikeViewer } from "./features/tools/LookalikeViewer";
import { MessageScamView } from "./features/tools/MessageScamView";
import { PasswordBreachView } from "./features/tools/PasswordBreachView";
import { PasswordGeneratorView } from "./features/tools/PasswordGeneratorView";
import { PrivateDnsView } from "./features/tools/PrivateDnsView";
import { SystemUpdatesView } from "./features/tools/SystemUpdatesView";
import { TermsScannerView } from "./features/tools/TermsScannerView";
import { TextRedactorView } from "./features/tools/TextRedactorView";
import { ToolsDirectory } from "./features/tools/ToolsDirectory";
import { WifiCheckupView } from "./features/tools/WifiCheckupView";
import { VerdictSheet, type VerdictSheetData } from "./features/verdict/VerdictSheet";
import {
  checkLinkOffline,
  checkMessageScamOffline,
  clearAllHistory,
  DEFAULT_APP_SETTINGS,
  exitApp,
  getDeviceCheckupNative,
  loadHistory,
  loadSettings,
  saveSetting,
  type AppSettings,
  type DeviceCheckupReport,
  type HistoryEntry,
} from "./lib/tauri";
import { applyTheme } from "./lib/theme";
import type { ScreenRoute } from "./types/navigation";

function looksLikeSingleUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return /^(https?:\/\/|www\.)/i.test(trimmed) || /^[a-z0-9-]+\.[a-z]{2,}/i.test(trimmed);
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [checkup, setCheckup] = useState<DeviceCheckupReport>(() => getDeviceCheckupNative());
  const [route, setRoute] = useState<ScreenRoute>({ kind: "onboarding" });
  const [previousTab, setPreviousTab] = useState<NavTab>("home");
  const [exitOpen, setExitOpen] = useState(false);
  const [enteringFromTour, setEnteringFromTour] = useState(false);
  const [verdictData, setVerdictData] = useState<VerdictSheetData | null>(null);
  const scrollPositionsRef = useRef<Record<NavTab, number>>({
    home: 0,
    tools: 0,
    history: 0,
    settings: 0,
  });

  const refreshHistory = useCallback(() => {
    void loadHistory().then((rows) => setHistory(rows));
  }, []);

  const navigateTo = useCallback(
    (nextRoute: ScreenRoute) => {
      if (route.kind === "tab") {
        scrollPositionsRef.current[route.tab] = window.scrollY;
      }
      setRoute(nextRoute);
    },
    [route]
  );

  const runSmartCheck = useCallback(
    async (rawValue: string, source: "links" | "qr" = "links") => {
      const trimmed = rawValue.trim();
      if (!trimmed) return;
      try {
        if (looksLikeSingleUrl(trimmed)) {
          const res = await checkLinkOffline(trimmed, { saveToHistory: true, category: source });
          refreshHistory();
          setVerdictData({
            verdict: res.verdict,
            title: res.host || res.normalizedUrl,
            subtitle:
              res.removedParams.length > 0
                ? `${res.removedParams.length} tracking ${res.removedParams.length === 1 ? "tag" : "tags"} removed`
                : source === "qr"
                  ? "QR link previewed safely"
                  : "Offline link safety check",
            reasons: res.reasons,
            cleanLink: res.cleanedUrl,
            openUrl: res.cleanedUrl,
          });
        } else {
          const res = await checkMessageScamOffline(trimmed, true);
          refreshHistory();
          setVerdictData({
            verdict: res.verdict,
            title: trimmed.length > 64 ? `${trimmed.slice(0, 64)}...` : trimmed,
            subtitle: "Offline message scam check",
            reasons:
              res.signals.length > 0
                ? res.signals.map((s) => `${s.label}: ${s.detail}`)
                : [res.summary],
          });
        }
      } catch (err) {
        setVerdictData({
          verdict: "careful",
          title: trimmed,
          subtitle: "Could not inspect automatically",
          reasons: [err instanceof Error ? err.message : String(err)],
        });
      }
    },
    [refreshHistory]
  );

  useLayoutEffect(() => {
    if (typeof window === "undefined" || typeof window.scrollTo !== "function") return;
    if (route.kind === "tab") {
      const savedY = scrollPositionsRef.current[route.tab] ?? 0;
      window.scrollTo(0, savedY);
    } else {
      window.scrollTo(0, 0);
    }
  }, [route]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [loadedSettings, loadedHistory] = await Promise.all([loadSettings(), loadHistory()]);
      if (!active) return;
      setSettings(loadedSettings);
      setHistory(loadedHistory);
      applyTheme(loadedSettings.theme);
      if (loadedSettings.onboarding_completed) {
        setRoute({ kind: "tab", tab: "home" });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (route.kind === "onboarding") {
      applyTheme("light");
    } else {
      applyTheme(settings.theme);
    }
  }, [settings.theme, route.kind]);

  useEffect(() => {
    const handleBack = (event: Event) => {
      event.preventDefault();
      if (verdictData) {
        setVerdictData(null);
        return;
      }
      if (route.kind === "onboarding") {
        return;
      }
      if (route.kind === "tool" || route.kind === "trust" || route.kind === "scan") {
        navigateTo({ kind: "tab", tab: previousTab });
      } else {
        setExitOpen(true);
      }
    };
    window.addEventListener("pocketguard:back", handleBack);
    return () => window.removeEventListener("pocketguard:back", handleBack);
  }, [route, previousTab, verdictData, navigateTo]);

  useEffect(() => {
    const handleShared = (event: Event) => {
      const custom = event as CustomEvent<string>;
      const sharedText = custom.detail;
      if (typeof sharedText === "string" && sharedText.trim()) {
        setRoute({ kind: "tab", tab: "home" });
        void runSmartCheck(sharedText, "links");
      }
    };
    window.addEventListener("pocketguard:shared-text", handleShared);
    return () => window.removeEventListener("pocketguard:shared-text", handleShared);
  }, [runSmartCheck]);

  const handleUpdateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    void saveSetting(key, value);
  };

  const handleFinishOnboarding = () => {
    setExitOpen(false);
    handleUpdateSetting("onboarding_completed", true);
    setEnteringFromTour(true);
    setRoute({ kind: "tab", tab: "home" });
  };

  const handleClearHistory = () => {
    setHistory([]);
    void clearAllHistory();
  };

  const activeNavTab: NavTab =
    route.kind === "tab"
      ? route.tab
      : route.kind === "trust"
        ? "settings"
        : route.kind === "tool"
          ? "tools"
          : previousTab;

  if (route.kind === "onboarding") {
    return <OnboardingFlow onFinish={handleFinishOnboarding} />;
  }

  const routeKey =
    route.kind === "tab"
      ? `tab-${route.tab}`
      : route.kind === "tool"
        ? `tool-${route.toolId}`
        : route.kind === "trust"
          ? `trust-${route.pageId}`
          : route.kind;

  return (
    <div className="min-h-screen">
      <main
        key={routeKey}
        className={enteringFromTour && routeKey === "tab-home" ? "pg-home-zoom-in" : "pg-page-enter"}
      >
        {route.kind === "tab" && route.tab === "home" && (
          <HomeScreen
            history={history}
            checkup={checkup}
            onQuickCheck={(val) => void runSmartCheck(val, "links")}
            onOpenTool={(toolId) => {
              setEnteringFromTour(false);
              setPreviousTab("home");
              navigateTo({ kind: "tool", toolId });
            }}
            onOpenHistory={() => {
              setEnteringFromTour(false);
              navigateTo({ kind: "tab", tab: "history" });
            }}
          />
        )}

        {route.kind === "tab" && route.tab === "tools" && (
          <ToolsDirectory
            onOpenTool={(toolId) => {
              setPreviousTab("tools");
              navigateTo({ kind: "tool", toolId });
            }}
          />
        )}

        {route.kind === "tab" && route.tab === "history" && (
          <HistoryScreen entries={history} onClearHistory={handleClearHistory} />
        )}

        {route.kind === "tab" && route.tab === "settings" && (
          <SettingsScreen
            settings={settings}
            onUpdateSetting={handleUpdateSetting}
            onClearHistory={handleClearHistory}
            onReplayTour={() => navigateTo({ kind: "onboarding" })}
            onOpenTrustPage={(pageId) => {
              setPreviousTab("settings");
              navigateTo({ kind: "trust", pageId });
            }}
          />
        )}

        {route.kind === "tool" && route.toolId === "link-cleaner" && (
          <LinkCleanerView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
            onShowVerdict={setVerdictData}
          />
        )}

        {route.kind === "tool" && route.toolId === "email-header" && (
          <EmailHeaderView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "lookalike-viewer" && (
          <LookalikeViewer
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "message-scam" && (
          <MessageScamView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "file-inspector" && (
          <FileInspectorView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "file-hash" && (
          <FileHashView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "id-watermark" && (
          <IdWatermarkView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "text-redactor" && (
          <TextRedactorView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "terms-scanner" && (
          <TermsScannerView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "clipboard-cleaner" && (
          <ClipboardCleanerView
            autoClearEnabled={settings.clipboard_auto_clear}
            onToggleAutoClear={(val) => handleUpdateSetting("clipboard_auto_clear", val)}
            onCheckCopiedText={(val) => void runSmartCheck(val, "links")}
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
          />
        )}

        {route.kind === "tool" && route.toolId === "wifi-checkup" && (
          <WifiCheckupView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onOpenTool={(toolId) => navigateTo({ kind: "tool", toolId })}
            onReportUpdated={setCheckup}
          />
        )}

        {route.kind === "tool" && route.toolId === "app-permissions" && (
          <AppPermissionsView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "password-generator" && (
          <PasswordGeneratorView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "password-breach" && (
          <PasswordBreachView
            onlineEnabled={settings.online_breach_check}
            onToggleOnline={(val) => handleUpdateSetting("online_breach_check", val)}
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
          />
        )}

        {route.kind === "tool" && route.toolId === "private-dns" && (
          <PrivateDnsView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "account-checklist" && (
          <AccountChecklistView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "tool" && route.toolId === "emergency-playbook" && (
          <EmergencyPlaybookView
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
            onOpenTool={(toolId) => navigateTo({ kind: "tool", toolId })}
          />
        )}

        {route.kind === "tool" && route.toolId === "system-updates" && (
          <SystemUpdatesView onBack={() => navigateTo({ kind: "tab", tab: previousTab })} />
        )}

        {route.kind === "trust" && (
          <TrustPageView
            pageId={route.pageId}
            onBack={() => navigateTo({ kind: "tab", tab: "settings" })}
          />
        )}
      </main>

      {route.kind === "scan" && (
        <QrScannerStub
          onClose={() => navigateTo({ kind: "tab", tab: previousTab })}
          onScannedValue={(raw) => {
            navigateTo({ kind: "tab", tab: previousTab });
            void runSmartCheck(raw, "qr");
          }}
        />
      )}

      {route.kind !== "scan" && (
        <BottomPillNav
          activeTab={activeNavTab}
          onSelectTab={(tab) => {
            setEnteringFromTour(false);
            setPreviousTab(tab);
            navigateTo({ kind: "tab", tab });
          }}
          onScan={() => {
            setEnteringFromTour(false);
            setPreviousTab(activeNavTab);
            navigateTo({ kind: "scan" });
          }}
        />
      )}

      <VerdictSheet data={verdictData} onClose={() => setVerdictData(null)} />

      <ExitConfirmDialog
        open={exitOpen}
        onStay={() => setExitOpen(false)}
        onExit={() => {
          setExitOpen(false);
          void exitApp();
        }}
      />
    </div>
  );
}

export default App;
