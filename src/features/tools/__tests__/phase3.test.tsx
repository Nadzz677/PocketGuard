import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClipboardCleanerView } from "../ClipboardCleanerView";
import { FileHashView } from "../FileHashView";
import { FileInspectorView } from "../FileInspectorView";
import { IdWatermarkView } from "../IdWatermarkView";
import { TermsScannerView } from "../TermsScannerView";
import { TextRedactorView } from "../TextRedactorView";

describe("Phase 3 Files, Photos & Privacy Tools", () => {
  it("inspects a selected JPEG photo and randomizes its output filename", async () => {
    const onHistoryUpdated = vi.fn();
    render(<FileInspectorView onBack={vi.fn()} onHistoryUpdated={onHistoryUpdated} />);

    const input = screen.getByLabelText("Pick a file or photo to inspect") as HTMLInputElement;
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const file = new File([jpegBytes], "holiday.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText("holiday.jpg")).toBeInTheDocument();
      expect(screen.getAllByText(/JPEG image/i).length).toBeGreaterThan(0);
    });

    expect(screen.getByText("holiday_clean.jpg")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Randomize/i }));
    expect(screen.getByText(/^photo_[0-9a-f]{6}\.jpg$/)).toBeInTheDocument();
    expect(onHistoryUpdated).toHaveBeenCalled();
  });

  it("computes SHA-256 and highlights match vs mismatch in FileHashView", async () => {
    render(<FileHashView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);

    const input = screen.getByLabelText("Choose a file to verify SHA-256") as HTMLInputElement;
    const file = new File(["PocketGuard hash check"], "installer.apk", {
      type: "application/vnd.android.package-archive",
    });
    fireEvent.change(input, { target: { files: [file] } });

    let computedHash = "";
    await waitFor(() => {
      const hashBox = screen.getByText(/^[0-9a-f]{64}$/);
      computedHash = hashBox.textContent ?? "";
      expect(computedHash).toHaveLength(64);
    });

    const textarea = screen.getByPlaceholderText(/Paste the 64-character SHA-256/i);
    fireEvent.change(textarea, { target: { value: computedHash } });
    await waitFor(() => {
      expect(screen.getByText("Exact match")).toBeInTheDocument();
    });

    fireEvent.change(textarea, { target: { value: "0".repeat(64) } });
    await waitFor(() => {
      expect(screen.getByText("Mismatch")).toBeInTheDocument();
    });
  });

  it("renders ID photo watermark presets and updates text input", () => {
    render(<IdWatermarkView onBack={vi.fn()} />);

    expect(screen.getByLabelText("Watermarked photo preview")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "For bank" }));
    const input = screen.getByLabelText("Watermark text") as HTMLInputElement;
    expect(input.value).toBe("FOR BANK VERIFICATION ONLY");
  });

  it("redacts IC, phone, and card numbers live and respects category toggles", async () => {
    render(<TextRedactorView onBack={vi.fn()} />);

    await waitFor(() => {
      const output = screen.getByTestId("redacted-output");
      expect(output.textContent).toContain("[IC HIDDEN]");
      expect(output.textContent).toContain("[EMAIL HIDDEN]");
      expect(output.textContent).toContain("[PHONE HIDDEN]");
      expect(output.textContent).toContain("[CARD HIDDEN]");
      expect(screen.getByText(/4 sensitive items hidden/i)).toBeInTheDocument();
    });

    const phoneToggle = screen.getByRole("switch", { name: /Phone numbers/i });
    fireEvent.click(phoneToggle);

    await waitFor(() => {
      const output = screen.getByTestId("redacted-output");
      expect(output.textContent).toContain("+60 12-345 6789");
      expect(screen.getByText(/3 sensitive items hidden/i)).toBeInTheDocument();
    });
  });

  it("scans terms text and counts high-attention alerts and notes", async () => {
    const onHistoryUpdated = vi.fn();
    render(<TermsScannerView onBack={vi.fn()} onHistoryUpdated={onHistoryUpdated} />);

    fireEvent.click(screen.getByRole("button", { name: /Scan terms offline/i }));

    await waitFor(() => {
      expect(screen.getByText(/Shares or sells personal data/i)).toBeInTheDocument();
      expect(screen.getByText(/Limits your right to go to court/i)).toBeInTheDocument();
      expect(screen.getByText(/Automatic billing renewal/i)).toBeInTheDocument();
    });
    expect(onHistoryUpdated).toHaveBeenCalled();
  });

  it("wipes clipboard and triggers auto-clear toggle in ClipboardCleanerView", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText, readText: vi.fn().mockResolvedValue("https://example.com") },
      configurable: true,
    });
    const onToggleAutoClear = vi.fn();
    const onCheckCopiedText = vi.fn();

    render(
      <ClipboardCleanerView
        autoClearEnabled={false}
        onToggleAutoClear={onToggleAutoClear}
        onCheckCopiedText={onCheckCopiedText}
        onBack={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Clear clipboard now/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("");
      expect(screen.getByText(/Clipboard is clean/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("switch", { name: /Auto-clear after 60s/i }));
    expect(onToggleAutoClear).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: /Check copied link or message/i }));
    await waitFor(() => {
      expect(onCheckCopiedText).toHaveBeenCalledWith("https://example.com");
    });
  });
});
