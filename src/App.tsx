import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BottomPillNav, type NavTab } from "./components/ui";
import { ExitConfirmDialog } from "./features/exit/ExitConfirmDialog";
import { HistoryScreen } from "./features/history/HistoryScreen";
import { formatRelativeTime, HomeScreen } from "./features/home/HomeScreen";
import { AppLockOverlay } from "./features/lock/AppLockOverlay";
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
  clearClipboard,
  DEFAULT_APP_SETTINGS,
  deleteHistoryEntry,
  exitApp,
  getDeviceCheckupNative,
  loadHistory,
  loadSettings,
  requestBiometricAuthNative,
  resetAllLocalData,
  saveSetting,
  setScreenPrivacyNative,
  triggerHapticNative,
  type AppSettings,
  type DeviceCheckupReport,
  type HistoryEntry,
} from "./lib/tauri";
import { applyTheme } from "./lib/theme";
import type { ScreenRoute, ToolId } from "./types/navigation";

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
  const [routeStack, setRouteStack] = useState<ScreenRoute[]>([]);
  const [lastRootTab, setLastRootTab] = useState<NavTab>("home");
  const [exitOpen, setExitOpen] = useState(false);
  const [enteringFromTour, setEnteringFromTour] = useState(false);
  const [verdictData, setVerdictData] = useState<VerdictSheetData | null>(null);
  const [prefillLookalike, setPrefillLookalike] = useState<string | undefined>(undefined);
  const [appLocked, setAppLocked] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const themeInitializedRef = useRef(false);
  const wasBackgroundedRef = useRef(false);
  const clipboardTimerRef = useRef<number | null>(null);
  const scrollPositionsRef = useRef<Record<NavTab, number>>({
    home: 0,
    tools: 0,
    history: 0,
    settings: 0,
  });

  const refreshHistory = useCallback(() => {
    void loadHistory().then((rows) => setHistory(rows));
  }, []);

  const refreshCheckup = useCallback(() => {
    setCheckup(getDeviceCheckupNative());
  }, []);

  const promptUnlock = useCallback(async () => {
    setLockError(null);
    const res = await requestBiometricAuthNative("Verify to open PocketGuard");
    if (res.ok) {
      setAppLocked(false);
      setLockError(null);
    } else if (res.error) {
      setLockError(res.error);
    }
  }, []);

  const pushRoute = useCallback(
    (nextRoute: ScreenRoute) => {
      if (route.kind === "tab") {
        scrollPositionsRef.current[route.tab] = window.scrollY;
        setLastRootTab(route.tab);
      }
      if (nextRoute.kind === "tab") {
        setRouteStack([]);
        setLastRootTab(nextRoute.tab);
      } else if (route.kind !== "onboarding") {
        setRouteStack((prev) => [...prev, route]);
      }
      setRoute(nextRoute);
    },
    [route]
  );

  const popRoute = useCallback(() => {
    if (routeStack.length > 0) {
      const target = routeStack[routeStack.length - 1];
      setRouteStack((prev) => prev.slice(0, -1));
      setRoute(target);
      return;
    }
    setRoute({ kind: "tab", tab: lastRootTab });
  }, [routeStack, lastRootTab]);

  const openTool = useCallback(
    (toolId: ToolId) => {
      triggerHapticNative(settings.haptics_enabled);
      setEnteringFromTour(false);
      pushRoute({ kind: "tool", toolId });
    },
    [pushRoute, settings.haptics_enabled]
  );

  const handleDeleteHistoryItem = useCallback((id: number) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    void deleteHistoryEntry(id);
  }, []);

  const openHistoryVerdict = useCallback(
    (entry: HistoryEntry) => {
      setVerdictData({
        verdict: entry.verdict,
        title: entry.title,
        subtitle: `${entry.category.toUpperCase()} · ${formatRelativeTime(entry.createdAt)}`,
        reasons: [entry.summary],
        copyText: `${entry.title}: ${entry.summary}`,
        onDelete: () => handleDeleteHistoryItem(entry.id),
      });
    },
    [handleDeleteHistoryItem]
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
      setScreenPrivacyNative(loadedSettings.screen_privacy);
      if (loadedSettings.onboarding_completed) {
        setRoute({ kind: "tab", tab: "home" });
        if (loadedSettings.app_lock) {
          setAppLocked(true);
          void promptUnlock();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [promptUnlock]);

  useEffect(() => {
    setScreenPrivacyNative(settings.screen_privacy);
  }, [settings.screen_privacy]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "hidden") {
        wasBackgroundedRef.current = true;
        if (settings.app_lock && route.kind !== "onboarding") {
          setAppLocked(true);
        }
        return;
      }
      if (document.visibilityState === "visible") {
        refreshCheckup();
        if (wasBackgroundedRef.current && settings.app_lock && route.kind !== "onboarding") {
          wasBackgroundedRef.current = false;
          setAppLocked(true);
          void promptUnlock();
        }
      }
    };
    window.addEventListener("focus", refreshCheckup);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", refreshCheckup);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshCheckup, settings.app_lock, route.kind, promptUnlock]);

  // Global 60-second auto-clear clipboard whenever enabled and anything is copied inside PocketGuard
  useEffect(() => {
    if (!settings.clipboard_auto_clear) {
      if (clipboardTimerRef.current !== null) {
        window.clearTimeout(clipboardTimerRef.current);
        clipboardTimerRef.current = null;
      }
      return;
    }
    const scheduleClear = () => {
      if (clipboardTimerRef.current !== null) {
        window.clearTimeout(clipboardTimerRef.current);
      }
      clipboardTimerRef.current = window.setTimeout(() => {
        void clearClipboard();
        clipboardTimerRef.current = null;
      }, 60_000);
    };
    window.addEventListener("pocketguard:copied", scheduleClear);
    return () => {
      window.removeEventListener("pocketguard:copied", scheduleClear);
      if (clipboardTimerRef.current !== null) {
        window.clearTimeout(clipboardTimerRef.current);
        clipboardTimerRef.current = null;
      }
    };
  }, [settings.clipboard_auto_clear]);

  useEffect(() => {
    const mode = route.kind === "onboarding" ? "light" : settings.theme;
    applyTheme(mode, { animate: themeInitializedRef.current });
    themeInitializedRef.current = true;

    if (mode !== "system" || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system", { animate: true });
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [settings.theme, route.kind]);

  useEffect(() => {
    const handleBack = (event: Event) => {
      event.preventDefault();
      if (appLocked) {
        return;
      }
      if (verdictData) {
        setVerdictData(null);
        return;
      }
      if (route.kind === "onboarding") {
        return;
      }
      if (route.kind === "tool" || route.kind === "trust" || route.kind === "scan") {
        popRoute();
      } else {
        setExitOpen(true);
      }
    };
    window.addEventListener("pocketguard:back", handleBack);
    return () => window.removeEventListener("pocketguard:back", handleBack);
  }, [route, verdictData, appLocked, popRoute]);

  useEffect(() => {
    const handleShared = (event: Event) => {
      const custom = event as CustomEvent<string>;
      const sharedText = custom.detail;
      if (typeof sharedText === "string" && sharedText.trim()) {
        setRouteStack([]);
        setRoute({ kind: "tab", tab: "home" });
        void runSmartCheck(sharedText, "links");
      }
    };
    window.addEventListener("pocketguard:shared-text", handleShared);
    return () => window.removeEventListener("pocketguard:shared-text", handleShared);
  }, [runSmartCheck]);

  const handleUpdateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    triggerHapticNative(settings.haptics_enabled);
    setSettings((prev) => ({ ...prev, [key]: value }));
    void saveSetting(key, value);
  };

  const handleFinishOnboarding = () => {
    setExitOpen(false);
    setRouteStack([]);
    handleUpdateSetting("onboarding_completed", true);
    setEnteringFromTour(true);
    setRoute({ kind: "tab", tab: "home" });
  };

  const handleClearHistory = () => {
    triggerHapticNative(settings.haptics_enabled);
    setHistory([]);
    void clearAllHistory();
  };

  const handleResetAllData = () => {
    triggerHapticNative(settings.haptics_enabled);
    setHistory([]);
    setAppLocked(false);
    setSettings({ ...DEFAULT_APP_SETTINGS, onboarding_completed: true });
    setScreenPrivacyNative(false);
    void resetAllLocalData();
  };

  const activeNavTab: NavTab =
    route.kind === "tab"
      ? route.tab
      : route.kind === "trust"
        ? "settings"
        : route.kind === "tool"
          ? "tools"
          : lastRootTab;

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
      {route.kind !== "scan" && (
        <div
          aria-hidden="true"
          className="pg-status-scrim pointer-events-none fixed inset-x-0 top-0 z-20"
        />
      )}
      <main
        key={routeKey}
        className={enteringFromTour && routeKey === "tab-home" ? "pg-home-zoom-in" : "pg-page-enter"}
      >
        {route.kind === "tab" && route.tab === "home" && (
          <HomeScreen
            history={history}
            checkup={checkup}
            onQuickCheck={(val) => void runSmartCheck(val, "links")}
            onOpenTool={openTool}
            onOpenHistory={() => {
              setEnteringFromTour(false);
              pushRoute({ kind: "tab", tab: "history" });
            }}
            onInspectHistoryEntry={openHistoryVerdict}
          />
        )}

        {route.kind === "tab" && route.tab === "tools" && (
          <ToolsDirectory onOpenTool={openTool} />
        )}

        {route.kind === "tab" && route.tab === "history" && (
          <HistoryScreen
            entries={history}
            onClearHistory={handleClearHistory}
            onSelectEntry={openHistoryVerdict}
          />
        )}

        {route.kind === "tab" && route.tab === "settings" && (
          <SettingsScreen
            settings={settings}
            historyCount={history.length}
            onUpdateSetting={handleUpdateSetting}
            onClearHistory={handleClearHistory}
            onResetAllData={handleResetAllData}
            onReplayTour={() => {
              setRouteStack([]);
              setRoute({ kind: "onboarding" });
            }}
            onOpenTrustPage={(pageId) => {
              triggerHapticNative(settings.haptics_enabled);
              pushRoute({ kind: "trust", pageId });
            }}
          />
        )}

        {route.kind === "tool" && route.toolId === "link-cleaner" && (
          <LinkCleanerView
            onBack={popRoute}
            onHistoryUpdated={refreshHistory}
            onShowVerdict={setVerdictData}
          />
        )}

        {route.kind === "tool" && route.toolId === "email-header" && (
          <EmailHeaderView onBack={popRoute} onHistoryUpdated={refreshHistory} />
        )}

        {route.kind === "tool" && route.toolId === "lookalike-viewer" && (
          <LookalikeViewer
            initialUrl={prefillLookalike}
            onBack={() => {
              setPrefillLookalike(undefined);
              popRoute();
            }}
            onHistoryUpdated={refreshHistory}
          />
        )}

        {route.kind === "tool" && route.toolId === "message-scam" && (
          <MessageScamView
            onBack={popRoute}
            onHistoryUpdated={refreshHistory}
            onInspectLink={(url) => {
              setPrefillLookalike(url);
              openTool("lookalike-viewer");
            }}
          />
        )}

        {route.kind === "tool" && route.toolId === "file-inspector" && (
          <FileInspectorView onBack={popRoute} onHistoryUpdated={refreshHistory} />
        )}

        {route.kind === "tool" && route.toolId === "file-hash" && (
          <FileHashView onBack={popRoute} onHistoryUpdated={refreshHistory} />
        )}

        {route.kind === "tool" && route.toolId === "id-watermark" && (
          <IdWatermarkView onBack={popRoute} />
        )}

        {route.kind === "tool" && route.toolId === "text-redactor" && (
          <TextRedactorView onBack={popRoute} />
        )}

        {route.kind === "tool" && route.toolId === "terms-scanner" && (
          <TermsScannerView onBack={popRoute} onHistoryUpdated={refreshHistory} />
        )}

        {route.kind === "tool" && route.toolId === "clipboard-cleaner" && (
          <ClipboardCleanerView
            autoClearEnabled={settings.clipboard_auto_clear}
            onToggleAutoClear={(val) => handleUpdateSetting("clipboard_auto_clear", val)}
            onCheckCopiedText={(val) => void runSmartCheck(val, "links")}
            onBack={popRoute}
          />
        )}

        {route.kind === "tool" && route.toolId === "wifi-checkup" && (
          <WifiCheckupView
            onBack={popRoute}
            onOpenTool={openTool}
            onReportUpdated={setCheckup}
          />
        )}

        {route.kind === "tool" && route.toolId === "app-permissions" && (
          <AppPermissionsView onBack={popRoute} />
        )}

        {route.kind === "tool" && route.toolId === "password-generator" && (
          <PasswordGeneratorView onBack={popRoute} onOpenTool={openTool} />
        )}

        {route.kind === "tool" && route.toolId === "password-breach" && (
          <PasswordBreachView
            onlineEnabled={settings.online_breach_check}
            onToggleOnline={(val) => handleUpdateSetting("online_breach_check", val)}
            onBack={popRoute}
          />
        )}

        {route.kind === "tool" && route.toolId === "private-dns" && (
          <PrivateDnsView onBack={popRoute} />
        )}

        {route.kind === "tool" && route.toolId === "account-checklist" && (
          <AccountChecklistView onBack={popRoute} />
        )}

        {route.kind === "tool" && route.toolId === "emergency-playbook" && (
          <EmergencyPlaybookView onBack={popRoute} onOpenTool={openTool} />
        )}

        {route.kind === "tool" && route.toolId === "system-updates" && (
          <SystemUpdatesView onBack={popRoute} />
        )}

        {route.kind === "trust" && (
          <TrustPageView
            pageId={route.pageId}
            historyCount={history.length}
            onlineBreachEnabled={settings.online_breach_check}
            onBack={popRoute}
          />
        )}
      </main>

      {route.kind === "scan" && (
        <QrScannerStub
          onClose={popRoute}
          onScannedValue={(raw) => {
            popRoute();
            void runSmartCheck(raw, "qr");
          }}
        />
      )}

      {route.kind !== "scan" && (
        <BottomPillNav
          activeTab={activeNavTab}
          onSelectTab={(tab) => {
            triggerHapticNative(settings.haptics_enabled);
            setEnteringFromTour(false);
            pushRoute({ kind: "tab", tab });
          }}
          onScan={() => {
            triggerHapticNative(settings.haptics_enabled);
            setEnteringFromTour(false);
            pushRoute({ kind: "scan" });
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

      <AppLockOverlay
        open={appLocked}
        error={lockError}
        onUnlock={() => void promptUnlock()}
      />
    </div>
  );
}

export default App;
