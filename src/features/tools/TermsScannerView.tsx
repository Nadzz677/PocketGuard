import { useState } from "react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import { readFromClipboard, scanTermsOffline, type TermsScanResult } from "../../lib/tauri";

interface TermsScannerViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
}

const SAMPLE_TERMS =
  "By using this app you grant us a perpetual, irrevocable license to train our AI models, agree to binding arbitration, allow sharing with advertising partners, and accept that your plan will automatically renew unless you cancel prior to billing.";

export function TermsScannerView({ onBack, onHistoryUpdated }: TermsScannerViewProps) {
  const [text, setText] = useState(SAMPLE_TERMS);
  const [result, setResult] = useState<TermsScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runScan = async (value: string) => {
    setError(null);
    try {
      const res = await scanTermsOffline(value, true);
      setResult(res);
      onHistoryUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePaste = async () => {
    const pasted = await readFromClipboard();
    if (pasted.trim()) {
      setText(pasted.trim());
      void runScan(pasted.trim());
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Terms & privacy scanner" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Long terms and privacy policies hide things like auto-renewals or data sharing. Paste any text here to highlight the parts worth knowing." />

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Terms or privacy text
              </span>
              {text === SAMPLE_TERMS && (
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
              {text && (
                <button
                  type="button"
                  onClick={() => {
                    setText("");
                    setResult(null);
                  }}
                  style={{ color: "var(--pg-text-muted)" }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => void handlePaste()}
                style={{ color: "var(--pg-accent)" }}
              >
                Paste
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a Terms of Service or Privacy Policy excerpt here..."
            className="pg-input-well w-full resize-none p-3 text-xs leading-relaxed outline-none"
          />

          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
              {error}
            </p>
          )}
        </Card>

        <button
          type="button"
          onClick={() => void runScan(text)}
          className="pg-btn-primary w-full"
        >
          Scan terms offline
        </button>

        {result && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <VerdictPill status={result.verdict} />
              <span className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Checked on device
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Card padding="sm" className="text-center">
                <div
                  className="text-lg font-extrabold"
                  style={{
                    color:
                      result.alertCount > 0 ? "var(--pg-suspicious-fg)" : "var(--pg-safe-fg)",
                  }}
                >
                  {result.alertCount}
                </div>
                <div className="text-xs font-medium" style={{ color: "var(--pg-text-muted)" }}>
                  Alerts
                </div>
              </Card>
              <Card padding="sm" className="text-center">
                <div
                  className="text-lg font-extrabold"
                  style={{
                    color: result.noteCount > 0 ? "var(--pg-careful-fg)" : "var(--pg-safe-fg)",
                  }}
                >
                  {result.noteCount}
                </div>
                <div className="text-xs font-medium" style={{ color: "var(--pg-text-muted)" }}>
                  Notes
                </div>
              </Card>
            </div>

            <Card padding="sm">
              <p className="text-xs font-medium leading-relaxed">{result.summary}</p>
            </Card>

            {result.findings.map((finding) => (
              <Card key={finding.id} padding="sm" className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold">{finding.title}</div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor:
                        finding.severity === "alert"
                          ? "var(--pg-suspicious-bg)"
                          : "var(--pg-careful-bg)",
                      color:
                        finding.severity === "alert"
                          ? "var(--pg-suspicious-fg)"
                          : "var(--pg-careful-fg)",
                    }}
                  >
                    {finding.severity === "alert" ? "Alert" : "Note"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                  {finding.detail}
                </p>
                {finding.matchedExcerpt && (
                  <div
                    className="rounded-xl px-2.5 py-2 text-[11px] italic leading-relaxed"
                    style={{
                      backgroundColor: "var(--pg-surface-muted)",
                      color: "var(--pg-text-secondary)",
                    }}
                  >
                    {finding.matchedExcerpt}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
