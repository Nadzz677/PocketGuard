import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VerdictPill } from "../../../components/ui";
import { IdWatermarkView } from "../IdWatermarkView";
import { PasswordGeneratorView } from "../PasswordGeneratorView";
import { ToolsDirectory } from "../ToolsDirectory";

describe("Phase 4.7 Tool Upgrades, Unified Directory & Compact VerdictPill", () => {
  it("renders single-line compact VerdictPill for list rows", () => {
    render(<VerdictPill status="careful" compact />);
    const label = screen.getByText("Careful");
    expect(label.parentElement).toHaveClass("whitespace-nowrap", "shrink-0");
  });

  it("includes all 18 tools (including Homepage tools) and filters via search in ToolsDirectory", () => {
    render(<ToolsDirectory onOpenTool={vi.fn()} />);

    expect(screen.getByText("Message scam check")).toBeInTheDocument();
    expect(screen.getByText("File, APK & photo inspector")).toBeInTheDocument();
    expect(screen.getByText("Device & Wi-Fi checkup")).toBeInTheDocument();

    const search = screen.getByLabelText("Search tools");
    fireEvent.change(search, { target: { value: "GPS" } });
    expect(screen.getByText("File, APK & photo inspector")).toBeInTheDocument();
    expect(screen.queryByText("Password generator")).not.toBeInTheDocument();
  });

  it("supports offline password strength testing tab in PasswordGeneratorView", async () => {
    render(<PasswordGeneratorView onBack={vi.fn()} />);

    await waitFor(() => {
      expect((screen.getByTestId("generated-password").textContent ?? "").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Test strength/i }));
    const input = screen.getByLabelText(/Test your own password offline/i);

    fireEvent.change(input, { target: { value: "password123" } });
    expect(screen.getByText(/Weak · Easy to guess/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Timber#Lantern94!Quartz" } });
    expect(screen.getByText(/Very strong · Very hard to guess/i)).toBeInTheDocument();
  });

  it("shows watermark color presets and EXIF stripping reassurance in IdWatermarkView", () => {
    render(<IdWatermarkView onBack={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Teal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Charcoal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Red" })).toBeInTheDocument();
    expect(
      screen.getByText(/GPS and camera metadata are automatically removed/i)
    ).toBeInTheDocument();
  });
});
