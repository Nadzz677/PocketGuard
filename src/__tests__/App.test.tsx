import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";

describe("PocketGuard App Shell", () => {
  it("completes onboarding, browses all 15 tools, and keeps online checks OFF by default", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText("Welcome to PocketGuard")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(await screen.findByText("No recent checks yet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tools" }));
    expect(
      screen.getByText("18 offline-first tools to check, clean, and protect your phone.")
    ).toBeInTheDocument();
    expect(screen.getByText("System updates")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Links" }));
    expect(screen.getByText("Link cleaner")).toBeInTheDocument();
    expect(screen.queryByText("System updates")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("switch", { name: "Password breach check" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.getByRole("switch", { name: "App lock" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.getByRole("switch", { name: "Hide app preview & screenshots" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.queryByText("Private on your phone")).not.toBeInTheDocument();
  });

  it("opens Leave PocketGuard? confirmation when back event fires on a root tab", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Skip" }));
    await screen.findByText("No recent checks yet");

    act(() => {
      window.dispatchEvent(new Event("pocketguard:back"));
    });

    expect(await screen.findByText("Leave PocketGuard?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stay" }));
    expect(screen.queryByText("Leave PocketGuard?")).not.toBeInTheDocument();
  });

  it("does not queue Leave PocketGuard? when back gesture fires during Welcome Tour", async () => {
    const user = userEvent.setup();
    render(<App />);

    act(() => {
      window.dispatchEvent(new Event("pocketguard:back"));
    });

    await user.click(screen.getByRole("button", { name: "Skip" }));
    await screen.findByText("No recent checks yet");
    expect(screen.queryByText("Leave PocketGuard?")).not.toBeInTheDocument();
  });
});
