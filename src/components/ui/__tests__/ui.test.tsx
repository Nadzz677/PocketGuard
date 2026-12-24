import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  BottomPillNav,
  ConfirmDialog,
  ExplainerBox,
  ToggleRow,
  VerdictPill,
} from "../index";

describe("PocketGuard shared UI primitives", () => {
  it("renders plain-English VerdictPill states", () => {
    const { rerender } = render(<VerdictPill status="safe" />);
    expect(screen.getByText("Safe")).toBeInTheDocument();

    rerender(<VerdictPill status="careful" />);
    expect(screen.getByText("Be careful")).toBeInTheDocument();

    rerender(<VerdictPill status="suspicious" />);
    expect(screen.getByText("Suspicious")).toBeInTheDocument();
  });

  it("renders ExplainerBox with 'In simple words' heading and body", () => {
    render(<ExplainerBox text="Strips hidden tracking tags before you share." />);
    expect(screen.getByText("In simple words")).toBeInTheDocument();
    expect(screen.getByText("Strips hidden tracking tags before you share.")).toBeInTheDocument();
  });

  it("switches tabs and triggers scan from BottomPillNav", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onScan = vi.fn();

    render(<BottomPillNav activeTab="home" onSelectTab={onSelect} onScan={onScan} />);

    await user.click(screen.getByRole("button", { name: "Tools" }));
    expect(onSelect).toHaveBeenCalledWith("tools");

    await user.click(screen.getByRole("button", { name: "Scan QR code" }));
    expect(onScan).toHaveBeenCalledTimes(1);
  });

  it("toggles ToggleRow with accessible switch state", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ToggleRow
        title="URL lookup"
        subtitle="Checks website domains online"
        checked={false}
        onChange={onChange}
      />
    );

    const toggle = screen.getByRole("switch", { name: "URL lookup" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("renders ConfirmDialog actions cleanly", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDialog
        open
        title="Leave PocketGuard?"
        message="Are you sure you want to leave PocketGuard?"
        cancelLabel="Stay"
        confirmLabel="Exit"
        destructive
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );

    await user.click(screen.getByRole("button", { name: "Stay" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Exit" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
