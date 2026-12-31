import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccountChecklistView } from "../AccountChecklistView";
import { AppPermissionsView } from "../AppPermissionsView";
import { EmergencyPlaybookView } from "../EmergencyPlaybookView";
import { PasswordBreachView } from "../PasswordBreachView";
import { PasswordGeneratorView } from "../PasswordGeneratorView";
import { PrivateDnsView } from "../PrivateDnsView";
import { SystemUpdatesView } from "../SystemUpdatesView";
import { WifiCheckupView } from "../WifiCheckupView";

describe("Phase 4 Phone, Accounts & Device Checkup Tools", () => {
  it("displays 5 device checkup rows and opens linked tools in WifiCheckupView", () => {
    const onOpenTool = vi.fn();
    render(<WifiCheckupView onBack={vi.fn()} onOpenTool={onOpenTool} />);

    expect(screen.getByText("4/5")).toBeInTheDocument();
    expect(screen.getByText("Wi-Fi & network safety")).toBeInTheDocument();
    expect(screen.getByText("Screen lock protection")).toBeInTheDocument();
    expect(screen.getByText("USB debugging")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Open Private DNS guide/i }));
    expect(onOpenTool).toHaveBeenCalledWith("private-dns");
  });

  it("filters granted app permissions by category in AppPermissionsView", () => {
    render(<AppPermissionsView onBack={vi.fn()} />);

    expect(screen.getByText("Camera & Gallery")).toBeInTheDocument();
    expect(screen.getByText("Messenger")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mic" }));
    expect(screen.getByText("Messenger")).toBeInTheDocument();
    expect(screen.queryByText("Camera & Gallery")).not.toBeInTheDocument();
  });

  it("generates passwords and switches to passphrase mode in PasswordGeneratorView", async () => {
    render(<PasswordGeneratorView onBack={vi.fn()} />);

    await waitFor(() => {
      const val = screen.getByTestId("generated-password").textContent ?? "";
      expect(val.length).toBe(16);
    });

    fireEvent.click(screen.getByRole("button", { name: /^Passphrase$/i }));
    await waitFor(() => {
      const val = screen.getByTestId("generated-password").textContent ?? "";
      expect(val.split("-").length).toBe(5);
    });
  });

  it("keeps PasswordBreachView offline by default until opted in, then checks safely", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <PasswordBreachView onlineEnabled={false} onToggleOnline={onToggle} onBack={vi.fn()} />
    );

    expect(screen.getByText(/Offline by default/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Password to check/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("switch", { name: /Allow optional online breach check/i }));
    expect(onToggle).toHaveBeenCalledWith(true);

    rerender(<PasswordBreachView onlineEnabled={true} onToggleOnline={onToggle} onBack={vi.fn()} />);
    const input = screen.getByLabelText(/Password to check/i);
    fireEvent.change(input, { target: { value: "password" } });
    fireEvent.click(screen.getByRole("button", { name: /Check leak status/i }));

    await waitFor(() => {
      expect(screen.getByText(/Found in 9545824 public data leaks/i)).toBeInTheDocument();
      expect(screen.getByText(/Prefix sent: 5BAA6/i)).toBeInTheDocument();
    });
  });

  it("copies Private DNS hostname in PrivateDnsView", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<PrivateDnsView onBack={vi.fn()} />);
    expect(screen.getByText("dns.quad9.net")).toBeInTheDocument();

    const copyButtons = screen.getAllByRole("button", { name: /Copy/i });
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("dns.quad9.net");
    });
  });

  it("updates progress bar and filters big vs everyday items in AccountChecklistView", async () => {
    render(<AccountChecklistView onBack={vi.fn()} />);

    expect(screen.getByText("0 of 14 completed")).toBeInTheDocument();
    expect(screen.getByText("BIG ESSENTIALS")).toBeInTheDocument();
    expect(screen.getByText("SMALL EVERYDAY HABITS")).toBeInTheDocument();

    const firstBox = screen.getByRole("checkbox", { name: /Turn on 2-step login on email/i });
    fireEvent.click(firstBox);

    await waitFor(() => {
      expect(screen.getByText("1 of 14 completed")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("tab", { name: "Everyday" }));
    expect(screen.queryByText("BIG ESSENTIALS")).not.toBeInTheDocument();
    expect(screen.getByText("SMALL EVERYDAY HABITS")).toBeInTheDocument();
  });

  it("supports all 8 emergency recovery scenarios in EmergencyPlaybookView", () => {
    const onOpenTool = vi.fn();
    render(<EmergencyPlaybookView onBack={vi.fn()} onOpenTool={onOpenTool} />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(8);

    fireEvent.click(screen.getByRole("tab", { name: "Lost phone" }));
    expect(screen.getByText(/Lock and locate via Find My Device/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Bank scam call" }));
    expect(screen.getByText(/Hang up immediately/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create a fresh password/i }));
    expect(onOpenTool).toHaveBeenCalledWith("password-generator");
  });

  it("shows Android OS, security patch, Play services, and WebView in SystemUpdatesView", () => {
    render(<SystemUpdatesView onBack={vi.fn()} />);

    expect(screen.getByText("Android OS version")).toBeInTheDocument();
    expect(screen.getByText("Android security patch")).toBeInTheDocument();
    expect(screen.getByText("Google Play services")).toBeInTheDocument();
    expect(screen.getByText("In-app browser engine (WebView)")).toBeInTheDocument();
  });
});
