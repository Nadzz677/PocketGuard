import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import {
  checkLinkOffline,
  copyToClipboard,
  readFromClipboard,
  type LinkCheckResult,
} from "../../lib/tauri";
import type { VerdictSheetData } from "../verdict/VerdictSheet";

interface LinkCleanerViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
  onShowVerdict: (data: VerdictSheetData) => void;
}

const SAMPLE_URL =
  "https://shop.example.com/item?utm_source=email&fbclid=IwAR3&ref=promo";

export function LinkCleanerView({
  onBack,
  onHistoryUpdated,
  onShowVerdict,
}: LinkCleanerViewProps) {
  const [rawUrl, setRawUrl] = useState(SAMPLE_URL);
  const [result, setResult] = useState<LinkCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runCheck = async (value: string, openVerdict = false) => {
    setError(null);
    try {
      const res = await checkLinkOffline(value, { saveToHistory: true, category: "links" });
      setResult(res);
      onHistoryUpdated();
      if (openVerdict) {
        onShowVerdict({
          verdict: res.verdict,
          title: res.host || res.normalizedUrl,
          subtitle:
            res.removedParams.length > 0
              ? `${res.removedParams.length} tracking ${res.removedParams.length === 1 ? "tag" : "tags"} removed`
              : "Offline link safety check",
          reasons: res.reasons,
          cleanLink: res.cleanedUrl,
          openUrl: res.cleanedUrl,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text.trim()) {
      setRawUrl(text.trim());
      void runCheck(text.trim(), false);
    }
  };

  const handleCopyClean = async () => {
    const target = result?.cleanedUrl;
    if (!target) return;
    await copyToClipboard(target);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Link cleaner" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="When you share a link from an email or app, hidden tags let companies track where you clicked it from. This strips those tags so you share the clean link." />

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Pasted link
              </span>
              {rawUrl === SAMPLE_URL && (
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
              {rawUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setRawUrl("");
                    setResult(null);
                    setError(null);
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
            rows={3}
            value={rawUrl}
            onChange={(e) => {
              setRawUrl(e.target.value);
              setResult(null);
              setError(null);
            }}
            placeholder="Paste a link with tracking tags..."
            className="pg-input-well w-full resize-none p-3 text-xs leading-relaxed outline-none"
          />
          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
              {error}
            </p>
          )}
        </Card>

        {result && (
          <>
            <div
              className="text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              {result.removedParams.length}{" "}
              {result.removedParams.length === 1 ? "TAG REMOVED" : "TAGS REMOVED"}
            </div>

            {result.removedParams.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {result.removedParams.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--pg-accent-soft)",
                      color: "var(--pg-accent)",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                No tracking tags found in this link.
              </p>
            )}

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              CLEAN LINK
            </div>
            <Card padding="sm" className="space-y-1">
              <div className="break-all text-sm font-semibold">{result.cleanedUrl}</div>
              <div className="text-xs font-medium" style={{ color: "var(--pg-safe-fg)" }}>
                Ready to share without tracking
              </div>
            </Card>
          </>
        )}

        <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
          Supported tags: utm, fbclid, gclid, igshid, ref, and common ad trackers.
        </p>

        <div className="space-y-2.5 pt-1">
          {result ? (
            <button type="button" onClick={handleCopyClean} className="pg-btn-primary w-full gap-2">
              {copied ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.2} />
                  <span>Copied clean link</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.85} />
                  <span>Copy clean link</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void runCheck(rawUrl, false)}
              className="pg-btn-primary w-full"
            >
              Clean link
            </button>
          )}

          <button
            type="button"
            onClick={() => void runCheck(rawUrl, true)}
            className="pg-btn-secondary w-full"
          >
            Check safety
          </button>
        </div>
      </div>
    </div>
  );
}
