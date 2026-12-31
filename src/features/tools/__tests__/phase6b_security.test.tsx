import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../../App";
import { openExternalUrl } from "../../../lib/tauri";

describe("Phase 6B white-box security regressions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks dangerous non-http URL schemes in openExternalUrl", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    await openExternalUrl("javascript:alert(1)");
    await openExternalUrl("file:///data/data/com.nadzz677.pocketguard/pocketguard.db");
    await openExternalUrl("intent://scan/#Intent;scheme=zxing;end");
    await openExternalUrl("data:text/html,<script>alert(1)</script>");
    await openExternalUrl("vbscript:msgbox(1)");
    await openExternalUrl("");

    expect(openSpy).not.toHaveBeenCalled();

    await openExternalUrl("https://github.com/Nadzz677/PocketGuard");
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith(
      "https://github.com/Nadzz677/PocketGuard",
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("locks immediately on visibilityState=hidden when App Lock is enabled", async () => {
    render(<App />);

    // Enter app from onboarding
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    // Open Settings (after onboarding zoom-out transition completes) and switch on App lock
    const settingsBtn = await screen.findByRole("button", { name: /Settings/i });
    fireEvent.click(settingsBtn);
    const appLockSwitch = await screen.findByRole("switch", { name: /App lock/i });
    fireEvent.click(appLockSwitch);
    await screen.findByText("App lock turned on.");

    // Simulate app moving to background (hidden)
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    fireEvent(document, new Event("visibilitychange"));

    // Overlay must appear immediately BEFORE the app returns to foreground
    await waitFor(() => {
      expect(screen.getByText("PocketGuard is locked")).toBeTruthy();
    });

    // Restore visibilityState for subsequent tests
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
  });
});
