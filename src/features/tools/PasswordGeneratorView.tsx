import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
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

type PasswordTab = "random" | "passphrase" | "test";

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

function evaluateCustomPassword(value: string): {
  strength: GeneratedPassword["strength"];
  label: string;
  tips: string[];
} {
  if (!value) {
    return {
      strength: "weak",
      label: "Enter a password",
      tips: ["Type or paste a password above to test its strength offline."],
    };
  }
  let pool = 0;
  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSymbol = /[^A-Za-z0-9]/.test(value);
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasSymbol) pool += 32;

  const lower = value.toLowerCase();
  const isCommon = ["password", "123456", "qwerty", "admin", "letmein", "welcome", "abc123"].some(
    (w) => lower.includes(w)
  );
  const bits = isCommon ? 20 : Math.round(Math.log2(Math.max(pool, 2)) * value.length);

  const tips: string[] = [];
  if (isCommon) tips.push("Avoid common words or sequences like 123456 or password.");
  if (value.length < 12) tips.push("Use at least 12 to 16 characters.");
  if (!hasUpper || !hasLower) tips.push("Mix uppercase and lowercase letters.");
  if (!hasDigit) tips.push("Add at least one number.");
  if (!hasSymbol) tips.push("Add a symbol (like ! or #) for extra strength.");
  if (tips.length === 0) tips.push("Great length and character mix. Keep it unique to one account.");

  if (bits >= 85) return { strength: "very_strong", label: "Very strong", tips };
  if (bits >= 60) return { strength: "strong", label: "Strong", tips };
  if (bits >= 40) return { strength: "fair", label: "Fair", tips };
  return { strength: "weak", label: "Weak", tips };
}

export function PasswordGeneratorView({ onBack, onOpenTool }: PasswordGeneratorViewProps) {
  const [activeTab, setActiveTab] = useState<PasswordTab>("random");
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [generated, setGenerated] = useState<GeneratedPassword>({
    value: "",
    entropyBits: 0,
    strength: "strong",
    strengthLabel: "Strong",
  });
  const [copied, setCopied] = useState(false);
  const [testInput, setTestInput] = useState("");
  const [showTestInput, setShowTestInput] = useState(false);

  const regenerate = useCallback(async (opts: PasswordOptions) => {
    const result = await generatePasswordOffline(opts);
    setGenerated(result);
    setCopied(false);
  }, []);

  useEffect(() => {
    if (activeTab === "test") return;
    void regenerate({ ...options, mode: activeTab });
  }, [options, activeTab, regenerate]);

  const handleCopy = async () => {
    if (!generated.value) return;
    const ok = await copyToClipboard(generated.value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  const strengthMeta = STRENGTH_META[generated.strength] ?? STRENGTH_META.strong;
  const customEval = evaluateCustomPassword(testInput);
  const customMeta = STRENGTH_META[customEval.strength];

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Password generator" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Reusing the same password puts all your accounts at risk if one leaks. Create a fresh password or test your own password offline without saving or sending it anywhere." />

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "random", label: "Password" },
              { id: "passphrase", label: "Passphrase" },
              { id: "test", label: "Test strength" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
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

        {activeTab === "test" ? (
          <Card className="space-y-3">
            <label
              htmlFor="pg-strength-test"
              className="text-xs font-semibold"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              Test your own password offline
            </label>
            <div className="pg-input-well flex items-center gap-2 px-3 py-2">
              <input
                id="pg-strength-test"
                type={showTestInput ? "text" : "password"}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Type a password to test..."
                autoComplete="off"
                className="w-full bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setShowTestInput((v) => !v)}
                aria-label={showTestInput ? "Hide password" : "Show password"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ color: "var(--pg-text-muted)" }}
              >
                {showTestInput ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
              </button>
            </div>

            {testInput && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{ backgroundColor: customMeta.bg, color: customMeta.fg }}
                  >
                    {customEval.label} · {customMeta.plainHint}
                  </span>
                  <span className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                    {testInput.length} chars
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((seg) => (
                    <span
                      key={seg}
                      className="h-1.5 rounded-full transition-colors"
                      style={{
                        backgroundColor:
                          seg <= customMeta.segments ? customMeta.fg : "var(--pg-surface-muted)",
                      }}
                    />
                  ))}
                </div>
              </>
            )}

            <ul className="space-y-1 text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
              {customEval.tips.map((tip) => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </Card>
        ) : (
          <>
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
                  onClick={() => void regenerate({ ...options, mode: activeTab })}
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

            {activeTab === "random" ? (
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
          </>
        )}
      </div>
    </div>
  );
}
