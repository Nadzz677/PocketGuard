import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../../../App";
import type { HistoryEntry } from "../../../lib/tauri";
import { HistoryScreen } from "../../history/HistoryScreen";
import { FileHashView } from "../FileHashView";
import { LinkCleanerView } from "../LinkCleanerView";
import { MessageScamView } from "../MessageScamView";
import { TermsScannerView } from "../TermsScannerView";

describe("Phase 6A Frontend Stress, Boundary & Performance Suite", () => {
  it("handles 250 history entries across all date groups and filters accurately", () => {
    const now = Date.now();
    const entries: HistoryEntry[] = Array.from({ length: 250 }, (_, idx) => {
      const daysAgo = idx < 80 ? 0 : idx < 160 ? 1 : 4;
      const category = idx % 4 === 0 ? "links" : idx % 4 === 1 ? "files" : idx % 4 === 2 ? "qr" : "messages";
      return {
        id: idx + 1,
        category,
        title: `check-target-${idx}.example`,
        summary: idx === 200 ? "Unique needle summary" : `Checked entry number ${idx}`,
        verdict: idx % 3 === 0 ? "suspicious" : idx % 3 === 1 ? "careful" : "safe",
        createdAt: new Date(now - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
      };
    });

    const start = performance.now();
    render(<HistoryScreen entries={entries} onClearHistory={vi.fn()} onSelectEntry={vi.fn()} />);
    expect(screen.getByText("TODAY")).toBeInTheDocument();
    expect(screen.getByText("YESTERDAY")).toBeInTheDocument();
    expect(screen.getByText("EARLIER")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search past checks"), {
      target: { value: "Unique needle" },
    });
    expect(screen.getByText("check-target-200.example")).toBeInTheDocument();
    expect(screen.queryByText("check-target-1.example")).not.toBeInTheDocument();
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it("survives rapid tab switching and multi-level nested Back stack unwind without losing state", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => {
      expect(screen.getByText("Phone checkup")).toBeInTheDocument();
    });

    const tabs = ["Tools", "History", "Settings", "Home"] as const;
    for (let round = 0; round < 6; round++) {
      for (const tab of tabs) {
        fireEvent.click(screen.getByRole("button", { name: tab }));
      }
    }
    expect(screen.getByText("Phone checkup")).toBeInTheDocument();

    // Drill 3 levels: Tools -> Emergency playbook -> Password generator
    fireEvent.click(screen.getByRole("button", { name: "Tools" }));
    fireEvent.click(screen.getByText("Emergency playbook"));
    expect(screen.getByText("Emergency playbook")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create a fresh password/i }));
    await waitFor(() => {
      expect((screen.getByTestId("generated-password").textContent ?? "").length).toBeGreaterThan(0);
    });

    act(() => {
      window.dispatchEvent(new CustomEvent("pocketguard:back", { cancelable: true }));
    });
    expect(screen.getByRole("tab", { name: "Lost phone" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("pocketguard:back", { cancelable: true }));
    });
    expect(screen.getByText("18 offline-first tools to check, clean, and protect your phone.")).toBeInTheDocument();
  });

  it("gracefully handles empty and boundary inputs across core tool views", async () => {
    const { unmount } = render(
      <LinkCleanerView onBack={vi.fn()} onHistoryUpdated={vi.fn()} onShowVerdict={vi.fn()} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: "Clean link" }));
    await waitFor(() => {
      expect(screen.getByText(/Please enter a link to check/i)).toBeInTheDocument();
    });
    unmount();

    const msg = render(<MessageScamView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: /Check message offline/i }));
    await waitFor(() => {
      expect(screen.getByText(/Please paste a message to check/i)).toBeInTheDocument();
    });
    msg.unmount();

    const terms = render(<TermsScannerView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: /Scan terms offline/i }));
    await waitFor(() => {
      expect(screen.getByText(/Paste a Terms of Service or Privacy Policy/i)).toBeInTheDocument();
    });
    terms.unmount();

    render(<FileHashView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Verify fingerprint/i }));
    expect(screen.getByText(/Pick a downloaded file first/i)).toBeInTheDocument();
  });
});
