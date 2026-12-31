import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Lock, ShieldAlert } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar, VerdictPill } from "../../components/ui";
import { checkPasswordBreachOptIn, type BreachCheckResult } from "../../lib/tauri";

interface PasswordBreachViewProps {
  onlineEnabled: boolean;
  onToggleOnline: (enabled: boolean) => void;
  onBack: () => void;
}

export function PasswordBreachView({
  onlineEnabled,
  onToggleOnline,
  onBack,
}: PasswordBreachViewProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showHowPrivate, setShowHowPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BreachCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async () => {
    setError(null);
    setResult(null);
    if (!onlineEnabled) {
      setError("Turn on the optional online breach check switch first.");
      return;
    }
    setLoading(true);
    try {
      const res = await checkPasswordBreachOptIn(password);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Password breach check" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Checks if a password ever appeared in public data leaks. It stays off unless you switch it on, and your full password never leaves your phone." />

        <ToggleRow
          title="Allow optional online breach check"
          subtitle="Checks public leaks privately. Sends only 5 scrambled characters, never your password."
          checked={onlineEnabled}
          onChange={(val) => {
            onToggleOnline(val);
            setResult(null);
            setError(null);
          }}
        />

        {!onlineEnabled ? (
          <Card className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--pg-careful-bg)",
                  color: "var(--pg-careful-fg)",
                }}
              >
                <Lock size={20} strokeWidth={1.75} />
              </div>
              <div>
                <div className="text-sm font-bold">Offline by default</div>
                <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                  No network call is made until you turn the switch above on.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHowPrivate((prev) => !prev)}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold"
              style={{ color: "var(--pg-accent)" }}
            >
              <span>How does this stay private?</span>
              {showHowPrivate ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showHowPrivate && (
              <div
                className="space-y-1.5 rounded-xl p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--pg-surface-muted)",
                  color: "var(--pg-text-secondary)",
                }}
              >
                <p>1. Your phone scrambles your password locally (SHA-1 hash).</p>
                <p>2. Only the first 5 characters are sent to Have I Been Pwned (k-anonymity).</p>
                <p>3. Matching happens locally on your phone, and nothing is saved.</p>
              </div>
            )}
          </Card>
        ) : (
          <>
            <Card className="space-y-2.5">
              <label
                htmlFor="pg-breach-input"
                className="text-xs font-semibold"
                style={{ color: "var(--pg-text-secondary)" }}
              >
                Password to check
              </label>
              <div className="pg-input-well flex items-center gap-2 px-3 py-2">
                <input
                  id="pg-breach-input"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter a password to check..."
                  autoComplete="off"
                  className="w-full bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ color: "var(--pg-text-muted)" }}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
                </button>
              </div>
              {error && (
                <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
                  {error}
                </p>
              )}
            </Card>

            <button
              type="button"
              disabled={loading || !password}
              onClick={() => void handleCheck()}
              className="pg-btn-primary w-full disabled:opacity-50"
            >
              {loading ? "Checking safely..." : "Check leak status"}
            </button>

            {result && (
              <Card className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <VerdictPill status={result.verdict} />
                  <span className="font-mono text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                    Prefix sent: {result.prefixSent}
                  </span>
                </div>
                <p className="text-xs font-medium leading-relaxed">{result.summary}</p>
                {result.breached && (
                  <div
                    className="flex items-center gap-2 rounded-xl p-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--pg-suspicious-bg)",
                      color: "var(--pg-suspicious-fg)",
                    }}
                  >
                    <ShieldAlert size={16} strokeWidth={1.75} className="shrink-0" />
                    <span>Open Password generator to create a fresh unique replacement.</span>
                  </div>
                )}
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
