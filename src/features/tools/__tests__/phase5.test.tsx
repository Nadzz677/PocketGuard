import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_APP_SETTINGS } from "../../../lib/tauri";
import { HistoryScreen } from "../../history/HistoryScreen";
import { AppLockOverlay } from "../../lock/AppLockOverlay";
import { SettingsScreen } from "../../settings/SettingsScreen";
import { TrustPageView } from "../../settings/TrustPageView";
import { VerdictSheet } from "../../verdict/VerdictSheet";

describe("Phase 5 Settings Remaster, Privacy Receipt, App Lock & History Grouping", () => {
  it("renders decluttered Settings without top Private banner and confirms Reset all local data", () => {
    const onReset = vi.fn();
    render(
      <SettingsScreen
        settings={DEFAULT_APP_SETTINGS}
        historyCount={3}
        onUpdateSetting={vi.fn()}
        onClearHistory={vi.fn()}
        onResetAllData={onReset}
        onReplayTour={vi.fn()}
        onOpenTrustPage={vi.fn()}
      />
    );

    expect(screen.queryByText("Private on your phone")).not.toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "URL lookup" })).not.toBeInTheDocument();
    expect(screen.getByText("3 saved checks stored locally")).toBeInTheDocument();
    expect(screen.getByText("Permissions & data on this phone")).toBeInTheDocument();
    expect(screen.getByText("Open-source credits")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset all local data/i }));
    expect(onReset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Reset$/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("displays live local stats and minimal permissions in Privacy Receipt & Open-source Credits", () => {
    const { rerender } = render(
      <TrustPageView
        pageId="privacy-receipt"
        historyCount={4}
        onlineBreachEnabled={false}
        onBack={vi.fn()}
      />
    );
    expect(screen.getByText("Live local status")).toBeInTheDocument();
    expect(screen.getByText("0 (100% offline)")).toBeInTheDocument();
    expect(screen.getByText("No Location (GPS)")).toBeInTheDocument();

    rerender(<TrustPageView pageId="open-source" onBack={vi.fn()} />);
    expect(screen.getByText("Tauri v2 & Rust")).toBeInTheDocument();
    expect(screen.getByText("Have I Been Pwned API")).toBeInTheDocument();
  });

  it("renders AppLockOverlay and triggers unlock callback", () => {
    const onUnlock = vi.fn();
    render(
      <AppLockOverlay
        open={true}
        error="Fingerprint not recognized"
        onUnlock={onUnlock}
      />
    );
    expect(screen.getByText("PocketGuard is locked")).toBeInTheDocument();
    expect(screen.getByText("Fingerprint not recognized")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Unlock PocketGuard/i }));
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("groups History entries into TODAY and EARLIER and supports single-item delete in VerdictSheet", () => {
    const oldDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <HistoryScreen
        entries={[
          {
            id: 1,
            category: "links",
            title: "recent.example",
            summary: "Safe link",
            verdict: "safe",
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            category: "files",
            title: "old.apk",
            summary: "APK checked",
            verdict: "careful",
            createdAt: oldDate,
          },
        ]}
        onClearHistory={vi.fn()}
        onSelectEntry={vi.fn()}
      />
    );

    expect(screen.getByText("TODAY")).toBeInTheDocument();
    expect(screen.getByText("EARLIER")).toBeInTheDocument();

    const onDelete = vi.fn();
    const onClose = vi.fn();
    render(
      <VerdictSheet
        data={{
          verdict: "careful",
          title: "old.apk",
          reasons: ["APK checked"],
          onDelete,
        }}
        onClose={onClose}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Delete from history/i }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cancels ConfirmDialog when tapping the backdrop outside the card", () => {
    const onCancel = vi.fn();
    render(
      <SettingsScreen
        settings={DEFAULT_APP_SETTINGS}
        historyCount={2}
        onUpdateSetting={vi.fn()}
        onClearHistory={onCancel}
        onResetAllData={vi.fn()}
        onReplayTour={vi.fn()}
        onOpenTrustPage={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Clear check history/i }));
    expect(screen.getByText("Clear check history?")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("confirm-backdrop"));
    expect(screen.queryByText("Clear check history?")).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
