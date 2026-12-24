import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BottomPillNav, type NavTab } from "./components/ui";
import { ExitConfirmDialog } from "./features/exit/ExitConfirmDialog";
import { HistoryScreen } from "./features/history/HistoryScreen";
import { HomeScreen } from "./features/home/HomeScreen";
import { OnboardingFlow } from "./features/onboarding/OnboardingFlow";
import { QrScannerStub } from "./features/scan/QrScannerStub";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { TrustPageView } from "./features/settings/TrustPageView";
import { ToolPlaceholderView } from "./features/tools/ToolPlaceholderView";
import { ToolsDirectory } from "./features/tools/ToolsDirectory";
import {
  clearAllHistory,
  DEFAULT_APP_SETTINGS,
  exitApp,
  loadHistory,
  loadSettings,
  saveSetting,
  type AppSettings,
  type HistoryEntry,
} from "./lib/tauri";
import { applyTheme } from "./lib/theme";
import type { ScreenRoute } from "./types/navigation";

export function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [route, setRoute] = useState<ScreenRoute>({ kind: "onboarding" });
  const [previousTab, setPreviousTab] = useState<NavTab>("home");
  const [exitOpen, setExitOpen] = useState(false);
  const [enteringFromTour, setEnteringFromTour] = useState(false);
  const scrollPositionsRef = useRef<Record<NavTab, number>>({
    home: 0,
    tools: 0,
    history: 0,
    settings: 0,
  });

  const navigateTo = (nextRoute: ScreenRoute) => {
    if (route.kind === "tab") {
      scrollPositionsRef.current[route.tab] = window.scrollY;
    }
    setRoute(nextRoute);
  };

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
      if (route.kind === "onboarding") {
        // Ignore edge-back during onboarding so it never queues a stale exit dialog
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
  }, [route, previousTab]);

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

        {route.kind === "tool" && (
          <ToolPlaceholderView
            toolId={route.toolId}
            onBack={() => navigateTo({ kind: "tab", tab: previousTab })}
          />
        )}

        {route.kind === "trust" && (
          <TrustPageView
            pageId={route.pageId}
            onBack={() => navigateTo({ kind: "tab", tab: "settings" })}
          />
        )}
      </main>

      {route.kind === "scan" && (
        <QrScannerStub onClose={() => navigateTo({ kind: "tab", tab: previousTab })} />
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
