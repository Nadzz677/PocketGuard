import { syncSystemBarsNative } from "./tauri";

export type ThemeMode = "system" | "light" | "dark";

export function resolveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "light" || mode === "dark") {
    return mode;
  }
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyTheme(mode: ThemeMode, options?: { animate?: boolean }): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  const previous = root.getAttribute("data-theme");

  syncSystemBarsNative(resolved === "dark");

  if (!previous || previous === resolved || !options?.animate) {
    root.setAttribute("data-theme", resolved);
    return;
  }

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReduced && typeof document.startViewTransition === "function") {
    root.setAttribute("data-theme-switching", "true");
    try {
      const vt = document.startViewTransition(() => {
        root.setAttribute("data-theme", resolved);
      });
      void vt.finished.finally(() => {
        root.removeAttribute("data-theme-switching");
      });
      return;
    } catch {
      root.removeAttribute("data-theme-switching");
    }
  }

  root.setAttribute("data-theme", resolved);
}
