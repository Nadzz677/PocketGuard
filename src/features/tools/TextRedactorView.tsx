import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar } from "../../components/ui";
import {
  copyToClipboard,
  readFromClipboard,
  redactSensitiveTextOffline,
  type RedactionResult,
} from "../../lib/tauri";

interface TextRedactorViewProps {
  onBack: () => void;
}

const SAMPLE_TEXT =
  "Hi, my IC is 950123-14-5678, email alex.tan@example.com, phone +60 12-345 6789. Please refund to card 4532-1234-5678-9012.";

export function TextRedactorView({ onBack }: TextRedactorViewProps) {
  const [sourceText, setSourceText] = useState(SAMPLE_TEXT);
  const [viewMode, setViewMode] = useState<"redacted" | "original">("redacted");
  const [hideIc, setHideIc] = useState(true);
  const [hidePhone, setHidePhone] = useState(true);
  const [hideBankCard, setHideBankCard] = useState(true);
  const [hideEmail, setHideEmail] = useState(true);
  const [result, setResult] = useState<RedactionResult>({
    redactedText: "",
    hiddenCount: 0,
    icCount: 0,
    phoneCount: 0,
    bankCardCount: 0,
    emailCount: 0,
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const res = await redactSensitiveTextOffline(sourceText, {
        hideIc,
        hidePhone,
        hideBankCard,
        hideEmail,
      });
      if (active) setResult(res);
    })();
    return () => {
      active = false;
    };
  }, [sourceText, hideIc, hidePhone, hideBankCard, hideEmail]);

  const handlePaste = async () => {
    const pasted = await readFromClipboard();
    if (pasted.trim()) {
      setSourceText(pasted.trim());
    }
  };

  const handleCopy = async () => {
    if (!result.redactedText) return;
    const ok = await copyToClipboard(result.redactedText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Sensitive text redactor" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Need to forward a message or receipt without giving away private details? This automatically swaps IC, phone, email, and card numbers with hidden placeholders." />

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "redacted", label: "Redacted" },
              { id: "original", label: "Original" },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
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

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                {viewMode === "redacted" ? "Safe text preview" : "Original text"}
              </span>
              {sourceText === SAMPLE_TEXT && (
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
              {sourceText && (
                <button
                  type="button"
                  onClick={() => setSourceText("")}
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

          {viewMode === "original" ? (
            <textarea
              rows={5}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste text containing IC, phone, email, or bank card numbers..."
              className="pg-input-well w-full resize-none p-3 text-xs leading-relaxed outline-none"
            />
          ) : (
            <div
              className="pg-input-well min-h-[116px] whitespace-pre-wrap p-3 text-xs leading-relaxed"
              data-testid="redacted-output"
            >
              {result.redactedText || (
                <span style={{ color: "var(--pg-text-muted)" }}>
                  Switch to Original or tap Paste to redact sensitive details.
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-0.5">
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  result.hiddenCount > 0 ? "var(--pg-safe-bg)" : "var(--pg-surface-muted)",
                color:
                  result.hiddenCount > 0 ? "var(--pg-safe-fg)" : "var(--pg-text-muted)",
              }}
            >
              {result.hiddenCount} sensitive {result.hiddenCount === 1 ? "item" : "items"} hidden
            </span>
            <span className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
              Runs 100% offline
            </span>
          </div>
        </Card>

        <div className="space-y-2.5">
          <ToggleRow
            title="IC / ID numbers"
            subtitle={`MyKad, NRIC, SSN (${result.icCount} hidden)`}
            checked={hideIc}
            onChange={setHideIc}
          />
          <ToggleRow
            title="Phone numbers"
            subtitle={`Mobile and landline numbers (${result.phoneCount} hidden)`}
            checked={hidePhone}
            onChange={setHidePhone}
          />
          <ToggleRow
            title="Bank & card numbers"
            subtitle={`Debit, credit, and bank accounts (${result.bankCardCount} hidden)`}
            checked={hideBankCard}
            onChange={setHideBankCard}
          />
          <ToggleRow
            title="Email addresses"
            subtitle={`Personal and work emails (${result.emailCount} hidden)`}
            checked={hideEmail}
            onChange={setHideEmail}
          />
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="pg-btn-primary w-full gap-2"
        >
          {copied ? (
            <>
              <Check size={16} strokeWidth={1.75} />
              Redacted text copied
            </>
          ) : (
            <>
              <Copy size={16} strokeWidth={1.75} />
              Copy redacted text
            </>
          )}
        </button>
      </div>
    </div>
  );
}
