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

interface PasswordGeneratorViewProps {
  onBack: () => void;
}

export function PasswordGeneratorView({ onBack }: PasswordGeneratorViewProps) {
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
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const strengthColors =
    generated.strength === "very_strong" || generated.strength === "strong"
      ? { bg: "var(--pg-safe-bg)", fg: "var(--pg-safe-fg)" }
      : generated.strength === "fair"
        ? { bg: "var(--pg-careful-bg)", fg: "var(--pg-careful-fg)" }
        : { bg: "var(--pg-suspicious-bg)", fg: "var(--pg-suspicious-fg)" };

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
                  backgroundColor: active ? "var(--pg-charcoal)" : "var(--pg-surface)",
                  color: active ? "#FFFFFF" : "var(--pg-text-secondary)",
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
              style={{ backgroundColor: strengthColors.bg, color: strengthColors.fg }}
            >
              {generated.strengthLabel} · {generated.entropyBits} bits
            </span>
            <button
              type="button"
              onClick={() => void regenerate(options)}
              aria-label="Generate new password"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#0F766E]"
            >
              <RefreshCw size={14} strokeWidth={1.75} />
              New
            </button>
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
            className="pg-btn-primary inline-flex w-full items-center justify-center gap-2"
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
        </Card>

        {options.mode === "random" ? (
          <>
            <Card className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pg-pw-length" className="text-sm font-semibold">
                  Length
                </label>
                <span className="text-sm font-bold text-[#0F766E]">{options.length} characters</span>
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
                <span className="text-sm font-bold text-[#0F766E]">{options.wordCount} words</span>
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
                        className="min-h-[38px] rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: active ? "var(--pg-charcoal)" : "var(--pg-surface-muted)",
                          color: active ? "#FFFFFF" : "var(--pg-text-secondary)",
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
