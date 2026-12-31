import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { useState } from "react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import {
  checkEmailHeadersOffline,
  copyToClipboard,
  readFromClipboard,
  type HeaderCheckResult,
} from "../../lib/tauri";

interface EmailHeaderViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
}

const SAMPLE_HEADERS = `From: billing@bank-example.com
Reply-To: support@fast-help.co
Authentication-Results: spf=pass; dkim=none`;

export function EmailHeaderView({ onBack, onHistoryUpdated }: EmailHeaderViewProps) {
  const [rawHeaders, setRawHeaders] = useState(SAMPLE_HEADERS);
  const [result, setResult] = useState<HeaderCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHowTo, setShowHowTo] = useState(false);
  const [copied, setCopied] = useState(false);

  const runCheck = async (value: string) => {
    setError(null);
    try {
      const res = await checkEmailHeadersOffline(value, true);
      setResult(res);
      onHistoryUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text.trim()) {
      setRawHeaders(text.trim());
      void runCheck(text.trim());
    }
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const text = `PocketGuard Email Header Check (${result.verdict.toUpperCase()}): ${result.summary}`;
    await copyToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Email header check" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Every email carries a hidden shipping label showing where it really came from. This checks that label to spot fake senders." />

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Email headers
              </span>
              {rawHeaders === SAMPLE_HEADERS && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: "var(--pg-surface-muted)",
                    color: "var(--pg-text-muted)",
                  }}
                >
                  Sample
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              {rawHeaders && (
                <button
                  type="button"
                  onClick={() => {
                    setRawHeaders("");
                    setResult(null);
                  }}
                  style={{ color: "var(--pg-text-muted)" }}
                >
                  Clear
                </button>
              )}
              <button type="button" onClick={handlePaste} style={{ color: "var(--pg-accent)" }}>
                Paste
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={rawHeaders}
            onChange={(e) => setRawHeaders(e.target.value)}
            placeholder="Paste raw email headers here..."
            className="pg-input-well w-full resize-none p-3 font-mono text-xs leading-relaxed outline-none"
          />

          <button
            type="button"
            onClick={() => setShowHowTo((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold"
            style={{ color: "var(--pg-accent)" }}
          >
            <span>How to find email headers</span>
            {showHowTo ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showHowTo && (
            <div
              className="space-y-1.5 rounded-xl p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--pg-surface-muted)",
                color: "var(--pg-text-secondary)",
              }}
            >
              <p>
                <strong>Gmail (web):</strong> Open the email, tap the three-dot menu, and choose
                "Show original".
              </p>
              <p>
                <strong>Outlook (web):</strong> Open the email, tap the three-dot menu, then View
                &gt; View message source.
              </p>
              <p>
                <strong>Apple Mail:</strong> Choose View &gt; Message &gt; All Headers, then copy
                the top lines (From, Reply-To, Authentication-Results).
              </p>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
              {error}
            </p>
          )}
        </Card>

        {result && (
          <>
            <div className="flex items-center justify-between pt-1">
              <VerdictPill status={result.verdict} />
              <span className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Offline check
              </span>
            </div>

            <div className="space-y-2.5">
              {result.checks.map((item) => {
                const pillStatus =
                  item.status === "pass"
                    ? "safe"
                    : item.status === "fail"
                      ? "suspicious"
                      : "careful";
                const label =
                  item.status === "pass"
                    ? "Pass"
                    : item.status === "fail"
                      ? "Fail"
                      : item.status === "missing"
                        ? "Missing"
                        : "Careful";
                const friendlyTitle =
                  item.title === "SPF check"
                    ? "Sender server match (SPF)"
                    : item.title === "DKIM signature"
                      ? "Tamper seal (DKIM)"
                      : item.title === "DMARC policy"
                        ? "Domain lock policy (DMARC)"
                        : item.title;
                return (
                  <Card key={item.title} padding="sm" className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{friendlyTitle}</div>
                      <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                        {item.detail}
                      </div>
                    </div>
                    <VerdictPill status={pillStatus} label={label} />
                  </Card>
                );
              })}
            </div>
          </>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => void runCheck(rawHeaders)}
            className="pg-btn-primary w-full"
          >
            Check headers offline
          </button>

          {result && (
            <button type="button" onClick={handleCopySummary} className="pg-btn-secondary w-full gap-2">
              {copied ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.2} />
                  <span>Copied summary</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.85} />
                  <span>Copy summary</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
