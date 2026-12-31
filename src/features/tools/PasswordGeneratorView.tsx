import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar } from "../../components/ui";
import {
  copyToClipboard,
  DEFAULT_PASSWORD_OPTIONS,
  generatePasswordOffline,
  type GeneratedPassword,
  type PasswordOptions,
} from "../../lib/tauri";
import type { ToolId } from "../../types/navigation";

interface PasswordGeneratorViewProps {
  onBack: () => void;
  onOpenTool?: (toolId: ToolId) => void;
}

const STRENGTH_META: Record<
  GeneratedPassword["strength"],
  { segments: number; plainHint: string; bg: string; fg: string }
> = {
  weak: {
    segments: 1,
    plainHint: "Easy to guess",
    bg: "var(--pg-suspicious-bg)",
    fg: "var(--pg-suspicious-fg)",
  },
  fair: {
    segments: 2,
    plainHint: "Okay for low-risk sites",
    bg: "var(--pg-careful-bg)",
    fg: "var(--pg-careful-fg)",
  },
  strong: {
    segments: 3,
    plainHint: "Hard to guess",
    bg: "var(--pg-safe-bg)",
    fg: "var(--pg-safe-fg)",
  },
  very_strong: {
    segments: 4,
    plainHint: "Very hard to guess",
    bg: "var(--pg-safe-bg)",
    fg: "var(--pg-safe-fg)",
  },
};

export function PasswordGeneratorView({ onBack, onOpenTool }: PasswordGeneratorViewProps) {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [generated, setGenerated] = useState<GeneratedPassword>({
    value: "",
    entropyBits: 0,
    strength: "strong",
    strengthLabel: "Strong",
  });
  const [copied, setCopied] = useState(false);

  const regenerate = useCallback(async (opts: PasswordOptions) => {
    const result = await generatePasswordOffline(opts);
    setGenerated(result);
    setCopied(false);
  }, []);

  useEffect(() => {
    void regenerate(options);
  }, [options, regenerate]);

  const handleCopy = async () => {
    if (!generated.value) return;
    const ok = await copyToClipboard(generated.value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  const strengthMeta = STRENGTH_META[generated.strength] ?? STRENGTH_META.strong;

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Password generator" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Reusing the same password puts all your accounts at risk if one leaks. This creates a fresh, hard-to-guess password right on your phone without saving or sending it anywhere." />

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "random", label: "Random password" },
              { id: "passphrase", label: "Word passphrase" },
            ] as const
          ).map((tab) => {
            const active = options.mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOptions((prev) => ({ ...prev, mode: tab.id }))}
                className="min-h-[42px] rounded-full text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                  color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  border: active ? "none" : "1px solid var(--pg-border)",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={{ backgroundColor: strengthMeta.bg, color: strengthMeta.fg }}
            >
              {generated.strengthLabel} · {strengthMeta.plainHint}
            </span>
            <button
              type="button"
              onClick={() => void regenerate(options)}
              aria-label="Generate new password"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{ color: "var(--pg-accent)" }}
            >
              <RefreshCw size={14} strokeWidth={1.75} />
              New
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((seg) => (
              <span
                key={seg}
                className="h-1.5 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    seg <= strengthMeta.segments ? strengthMeta.fg : "var(--pg-surface-muted)",
                }}
              />
            ))}
          </div>

          <div
            data-testid="generated-password"
            className="pg-input-well break-all p-3.5 text-center font-mono text-base font-bold tracking-wide"
          >
            {generated.value}
          </div>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="pg-btn-primary w-full gap-2"
          >
            {copied ? (
              <>
                <Check size={16} strokeWidth={1.75} />
                Copied to clipboard
              </>
            ) : (
              <>
                <Copy size={16} strokeWidth={1.75} />
                Copy password
              </>
            )}
          </button>

          {copied && onOpenTool && (
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[11.5px]">
              <span style={{ color: "var(--pg-text-muted)" }}>
                Tip: wipe clipboard after pasting.
              </span>
              <button
                type="button"
                onClick={() => onOpenTool("clipboard-cleaner")}
                className="font-semibold"
                style={{ color: "var(--pg-accent)" }}
              >
                Open cleaner
              </button>
            </div>
          )}
        </Card>

        {options.mode === "random" ? (
          <>
            <Card className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pg-pw-length" className="text-sm font-semibold">
                  Length
                </label>
                <span className="text-sm font-bold" style={{ color: "var(--pg-accent)" }}>
                  {options.length} characters
                </span>
              </div>
              <input
                id="pg-pw-length"
                type="range"
                min={8}
                max={32}
                value={options.length}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, length: Number(e.target.value) }))
                }
                className="w-full accent-[#0F766E]"
              />
            </Card>

            <div className="space-y-2.5">
              <ToggleRow
                title="Uppercase letters (A-Z)"
                checked={options.includeUpper}
                onChange={(v) => setOptions((prev) => ({ ...prev, includeUpper: v }))}
              />
              <ToggleRow
                title="Lowercase letters (a-z)"
                checked={options.includeLower}
                onChange={(v) => setOptions((prev) => ({ ...prev, includeLower: v }))}
              />
              <ToggleRow
                title="Numbers (0-9)"
                checked={options.includeNumbers}
                onChange={(v) => setOptions((prev) => ({ ...prev, includeNumbers: v }))}
              />
              <ToggleRow
                title="Symbols (!@#$)"
                checked={options.includeSymbols}
                onChange={(v) => setOptions((prev) => ({ ...prev, includeSymbols: v }))}
              />
              <ToggleRow
                title="Avoid confusing characters"
                subtitle="Skips 0, O, 1, l, and I so it is easier to read."
                checked={options.avoidLookalikes}
                onChange={(v) => setOptions((prev) => ({ ...prev, avoidLookalikes: v }))}
              />
            </div>
          </>
        ) : (
          <>
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="pg-word-count" className="text-sm font-semibold">
                  Number of words
                </label>
                <span className="text-sm font-bold" style={{ color: "var(--pg-accent)" }}>
                  {options.wordCount} words
                </span>
              </div>
              <input
                id="pg-word-count"
                type="range"
                min={3}
                max={6}
                value={options.wordCount}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, wordCount: Number(e.target.value) }))
                }
                className="w-full accent-[#0F766E]"
              />

              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                  Separator
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "-", label: "Dash (-)" },
                    { id: ".", label: "Dot (.)" },
                    { id: " ", label: "Space" },
                  ].map((sep) => {
                    const active = options.separator === sep.id;
                    return (
                      <button
                        key={sep.id}
                        type="button"
                        onClick={() => setOptions((prev) => ({ ...prev, separator: sep.id }))}
                        className="min-h-[40px] rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: active
                            ? "var(--pg-pill-active-bg)"
                            : "var(--pg-surface-muted)",
                          color: active
                            ? "var(--pg-pill-active-fg)"
                            : "var(--pg-text-secondary)",
                        }}
                      >
                        {sep.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            <ToggleRow
              title="Add 2-digit number"
              subtitle="Helps pass websites that require a number."
              checked={options.addNumberSuffix}
              onChange={(v) => setOptions((prev) => ({ ...prev, addNumberSuffix: v }))}
            />
          </>
        )}
      </div>
    </div>
  );
}
