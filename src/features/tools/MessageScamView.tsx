import { ScanEye } from "lucide-react";
import { useState } from "react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import {
  checkMessageScamOffline,
  readFromClipboard,
  type MessageCheckResult,
} from "../../lib/tauri";

interface MessageScamViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
  onInspectLink?: (url: string) => void;
}

const SAMPLE_MESSAGE =
  "URGENT: Your bank account is locked. Share your OTP and verify at https://paypa1-verify.co/login within 24 hours.";

export function MessageScamView({
  onBack,
  onHistoryUpdated,
  onInspectLink,
}: MessageScamViewProps) {
  const [text, setText] = useState(SAMPLE_MESSAGE);
  const [result, setResult] = useState<MessageCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runCheck = async (value: string) => {
    setError(null);
    try {
      const res = await checkMessageScamOffline(value, true);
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
      void runCheck(pasted.trim());
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Message scam check" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Paste any suspicious SMS, WhatsApp, or email text here. PocketGuard checks offline for urgency tricks, OTP requests, and fake links." />

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Message text
              </span>
              {text === SAMPLE_MESSAGE && (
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
              <button type="button" onClick={handlePaste} style={{ color: "var(--pg-accent)" }}>
                Paste
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a suspicious text message here..."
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
          onClick={() => void runCheck(text)}
          className="pg-btn-primary w-full"
        >
          Check message offline
        </button>

        {result && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <VerdictPill status={result.verdict} />
              <span className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Checked on device
              </span>
            </div>

            <Card padding="sm">
              <p className="text-xs font-medium leading-relaxed">{result.summary}</p>
            </Card>

            {result.signals.map((sig) => (
              <Card key={sig.label} padding="sm" className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold">{sig.label}</div>
                  <VerdictPill status={sig.severity} />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                  {sig.detail}
                </p>
              </Card>
            ))}

            {result.linksFound.length > 0 && (
              <div className="space-y-2 pt-1">
                <div
                  className="text-[11px] font-semibold tracking-wider"
                  style={{ color: "var(--pg-text-secondary)" }}
                >
                  LINKS FOUND IN MESSAGE ({result.linksFound.length})
                </div>
                {result.linksFound.map((link) => (
                  <Card key={link.normalizedUrl} padding="sm" className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold">{link.host || link.normalizedUrl}</span>
                      <VerdictPill status={link.verdict} />
                    </div>
                    {onInspectLink && (
                      <button
                        type="button"
                        onClick={() => onInspectLink(link.normalizedUrl)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold"
                        style={{ color: "var(--pg-accent)" }}
                      >
                        <ScanEye size={14} strokeWidth={1.75} />
                        Inspect in Lookalike viewer
                      </button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
