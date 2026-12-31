import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../../../App";
import { HistoryScreen } from "../../history/HistoryScreen";
import { SettingsScreen } from "../../settings/SettingsScreen";
import { DEFAULT_APP_SETTINGS } from "../../../lib/tauri";
import { LinkCleanerView } from "../LinkCleanerView";
import { MessageScamView } from "../MessageScamView";

describe("Phase 4.5 Audit Bug Fixes & UX Polish", () => {
  it("resets LinkCleanerView primary button when editing the link manually (B4)", async () => {
    render(
      <LinkCleanerView
        onBack={vi.fn()}
        onHistoryUpdated={vi.fn()}
        onShowVerdict={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /^Clean link$/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Copy clean link/i })).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText(/Paste a link with tracking tags/i);
    fireEvent.change(textarea, {
      target: { value: "https://another.example.com/item?utm_medium=social" },
    });

    expect(screen.getByRole("button", { name: /^Clean link$/i })).toBeInTheDocument();
  });

  it("asks confirmation before clearing check history from SettingsScreen (B5)", () => {
    const onClearHistory = vi.fn();
    render(
      <SettingsScreen
        settings={DEFAULT_APP_SETTINGS}
        historyCount={2}
        onUpdateSetting={vi.fn()}
        onClearHistory={onClearHistory}
        onResetAllData={vi.fn()}
        onReplayTour={vi.fn()}
        onOpenTrustPage={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Clear check history/i }));
    expect(onClearHistory).not.toHaveBeenCalled();
    expect(screen.getByText("Clear check history?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Clear$/i }));
    expect(onClearHistory).toHaveBeenCalledTimes(1);
  });

  it("surfaces embedded links inside MessageScamView and routes to Lookalike viewer (F1)", async () => {
    const onInspectLink = vi.fn();
    render(
      <MessageScamView
        onBack={vi.fn()}
        onHistoryUpdated={vi.fn()}
        onInspectLink={onInspectLink}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Check message offline/i }));
    await waitFor(() => {
      expect(screen.getByText(/LINKS FOUND IN MESSAGE/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Inspect in Lookalike viewer/i }));
    expect(onInspectLink).toHaveBeenCalledWith("https://paypa1-verify.co/login");
  });

  it("hides Clear history when empty and opens detail callback when tapping a history row (U2)", () => {
    const { rerender } = render(
      <HistoryScreen entries={[]} onClearHistory={vi.fn()} onSelectEntry={vi.fn()} />
    );
    expect(screen.queryByRole("button", { name: /Clear history/i })).not.toBeInTheDocument();

    const onSelectEntry = vi.fn();
    rerender(
      <HistoryScreen
        entries={[
          {
            id: 1,
            category: "links",
            title: "paypa1-verify.co",
            summary: "Lookalike domain spotted",
            verdict: "suspicious",
            createdAt: new Date().toISOString(),
          },
        ]}
        onClearHistory={vi.fn()}
        onSelectEntry={onSelectEntry}
      />
    );

    expect(screen.getByRole("button", { name: /Clear history/i })).toBeInTheDocument();
    fireEvent.click(screen.getByText("paypa1-verify.co"));
    expect(onSelectEntry).toHaveBeenCalledTimes(1);
  });

  it("pops one screen at a time across nested tools with LIFO back stack (B7)", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => {
      expect(screen.getByText("Phone checkup")).toBeInTheDocument();
    });

    // Home -> Wi-Fi checkup -> Private DNS guide
    fireEvent.click(screen.getByRole("button", { name: /Wi-Fi check/i }));
    expect(screen.getByText("Device & Wi-Fi checkup")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Open Private DNS guide/i }));
    expect(screen.getByText("Private DNS guide")).toBeInTheDocument();

    // First Back returns to Device & Wi-Fi checkup (NOT Home!)
    act(() => {
      window.dispatchEvent(new CustomEvent("pocketguard:back", { cancelable: true }));
    });
    expect(screen.getByText("Device & Wi-Fi checkup")).toBeInTheDocument();

    // Second Back returns to Home
    act(() => {
      window.dispatchEvent(new CustomEvent("pocketguard:back", { cancelable: true }));
    });
    expect(screen.getByText("Phone checkup")).toBeInTheDocument();
  });
});
