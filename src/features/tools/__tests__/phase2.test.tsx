import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../../../App";
import { EmailHeaderView } from "../EmailHeaderView";
import { LinkCleanerView } from "../LinkCleanerView";
import { LookalikeViewer } from "../LookalikeViewer";
import { MessageScamView } from "../MessageScamView";

describe("Phase 2 Core Link, QR & Message Checks", () => {
  it("strips tracking tags in LinkCleanerView and opens VerdictSheet on safety check", async () => {
    const user = userEvent.setup();
    const onShowVerdict = vi.fn();

    render(
      <LinkCleanerView
        onBack={vi.fn()}
        onHistoryUpdated={vi.fn()}
        onShowVerdict={onShowVerdict}
      />
    );

    await user.click(screen.getByRole("button", { name: "Clean link" }));
    expect(await screen.findByText("https://shop.example.com/item")).toBeInTheDocument();
    expect(screen.getByText("utm_source")).toBeInTheDocument();
    expect(screen.getByText("fbclid")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Check safety" }));
    expect(onShowVerdict).toHaveBeenCalledTimes(1);
  });

  it("highlights suspicious digit 1 in LookalikeViewer for paypa1-verify.co", async () => {
    const user = userEvent.setup();
    render(<LookalikeViewer onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Inspect characters" }));
    expect(await screen.findByText("Suspicious character spotted")).toBeInTheDocument();
    expect(screen.getByText("paypal.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy safe warning" })).toBeInTheDocument();
  });

  it("flags Reply-To mismatch and missing DKIM in EmailHeaderView", async () => {
    const user = userEvent.setup();
    render(<EmailHeaderView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Check headers offline" }));
    expect(await screen.findByText("Reply-To mismatch")).toBeInTheDocument();
    expect(screen.getByText("Tamper seal (DKIM)")).toBeInTheDocument();
    expect(screen.getByText("Be careful")).toBeInTheDocument();
  });

  it("flags OTP request and lookalike link in MessageScamView", async () => {
    const user = userEvent.setup();
    render(<MessageScamView onBack={vi.fn()} onHistoryUpdated={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Check message offline" }));
    expect(await screen.findByText("Asks for a secret code")).toBeInTheDocument();
    expect(screen.getByText("Uses urgency or fear")).toBeInTheDocument();
  });

  it("runs Home quick-check bar and opens VerdictSheet", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Skip" }));
    const input = await screen.findByLabelText("Paste link or message to check");
    await user.type(input, "paypa1-verify.co/login");
    await user.click(screen.getByRole("button", { name: "Check" }));

    expect(await screen.findByRole("dialog", { name: "Check result" })).toBeInTheDocument();
    expect(screen.getByText("Checked on device")).toBeInTheDocument();
    expect(screen.getByText("Suspicious")).toBeInTheDocument();
  });
});
