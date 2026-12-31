import { Check, Copy, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import {
  checkLinkOffline,
  copyToClipboard,
  readFromClipboard,
  type LinkCheckResult,
} from "../../lib/tauri";

interface LookalikeViewerProps {
  initialUrl?: string;
  onBack: () => void;
  onHistoryUpdated: () => void;
}

const SAMPLE_LOOKALIKE = "paypa1-verify.co/login";

export function LookalikeViewer({
  initialUrl,
  onBack,
  onHistoryUpdated,
}: LookalikeViewerProps) {
  const [urlInput, setUrlInput] = useState(initialUrl || SAMPLE_LOOKALIKE);
  const [result, setResult] = useState<LinkCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runCheck = async (value: string) => {
    setError(null);
    try {
      const res = await checkLinkOffline(value, { saveToHistory: true, category: "links" });
      setResult(res);
      onHistoryUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    if (initialUrl && initialUrl.trim()) {
      setUrlInput(initialUrl.trim());
      void checkLinkOffline(initialUrl.trim(), { saveToHistory: false, category: "links" })
        .then((res) => setResult(res))
        .catch(() => {});
    }
  }, [initialUrl]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text.trim()) {
      setUrlInput(text.trim());
      void runCheck(text.trim());
    }
  };

  const handleCopyWarning = async () => {
    if (!result?.lookalike) return;
    const warning = `Be careful: "${result.lookalike.host}" looks like a fake copy of ${result.lookalike.looksLikeDomain}. ${result.lookalike.explanation}`;
    await copyToClipboard(warning);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const lookalike = result?.lookalike ?? null;

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Lookalike viewer" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Scammers swap lookalike letters like the number 1 instead of the letter l to build fake sites. This zooms in so you can spot the trick right away." />

        <div className="pg-input-well flex min-h-[50px] items-center gap-2.5 px-3.5">
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Enter or paste a web address..."
            className="w-full bg-transparent text-sm font-medium outline-none"
          />
          <button
            type="button"
            onClick={handlePaste}
            className="shrink-0 text-xs font-semibold"
            style={{ color: "var(--pg-accent)" }}
          >
            Paste
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
            {error}
          </p>
        )}

        {result && (
          <>
            <div className="flex items-center justify-between pt-1">
              <span
                className="text-[11px] font-semibold tracking-wider"
                style={{ color: "var(--pg-text-secondary)" }}
              >
                CHARACTER CHECK
              </span>
              <VerdictPill status={result.verdict} />
            </div>

            {lookalike ? (
              <>
                <Card className="space-y-3">
                  <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                    Suspicious character spotted
                  </div>

                  <div className="break-all text-xl font-bold tracking-tight">
                    <span>{lookalike.host.slice(0, lookalike.highlightIndex)}</span>
                    <span
                      className="mx-0.5 inline-block rounded-lg px-1.5 py-0.5"
                      style={{
                        backgroundColor: "var(--pg-careful-bg)",
                        color: "var(--pg-careful-fg)",
                      }}
                    >
                      {lookalike.suspiciousChar}
                    </span>
                    <span>
                      {lookalike.host.slice(
                        lookalike.highlightIndex + lookalike.suspiciousChar.length
                      )}
                    </span>
                  </div>

                  <div className="border-t pt-2.5" style={{ borderColor: "var(--pg-border)" }}>
                    <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                      Real domain looks like
                    </div>
                    <div className="text-sm font-semibold" style={{ color: "var(--pg-safe-fg)" }}>
                      {lookalike.looksLikeDomain}
                    </div>
                  </div>
                </Card>

                <Card className="space-y-1">
                  <div className="text-sm font-semibold">Why this looks risky</div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
                    {lookalike.explanation}
                  </p>
                </Card>
              </>
            ) : (
              <Card className="space-y-1.5">
                <div className="text-sm font-semibold">No lookalike characters spotted</div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                  Domain checked: <span className="font-semibold">{result.host}</span>.{" "}
                  {result.reasons[0]}
                </p>
              </Card>
            )}
          </>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => void runCheck(urlInput)}
            className="pg-btn-primary w-full"
          >
            Inspect characters
          </button>

          {lookalike && (
            <button type="button" onClick={handleCopyWarning} className="pg-btn-secondary w-full gap-2">
              {copied ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.2} />
                  <span>Copied warning</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.85} />
                  <span>Copy safe warning</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
