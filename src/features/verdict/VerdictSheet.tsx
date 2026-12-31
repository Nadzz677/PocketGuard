import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { Card, VerdictPill, type VerdictStatus } from "../../components/ui";
import { copyToClipboard, openExternalUrl } from "../../lib/tauri";

export interface VerdictSheetData {
  verdict: VerdictStatus;
  title: string;
  subtitle?: string;
  reasons: string[];
  cleanLink?: string;
  openUrl?: string;
  copyText?: string;
  onDelete?: () => void;
}

interface VerdictSheetProps {
  data: VerdictSheetData | null;
  onClose: () => void;
}

export function VerdictSheet({ data, onClose }: VerdictSheetProps) {
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const copyPayload = data.cleanLink ?? data.copyText;

  const handleCopy = async () => {
    if (!copyPayload) return;
    await copyToClipboard(copyPayload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Check result"
      className="pg-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#18201E]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="pg-modal-card w-full max-w-[430px] rounded-t-[28px] px-5 pb-8 pt-3 shadow-2xl"
        style={{
          background: "var(--pg-canvas-gradient)",
          borderTop: "1px solid var(--pg-border)",
          paddingBottom: "calc(var(--pg-inset-bottom, env(safe-area-inset-bottom, 0px)) + 24px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#CBD5CE]" />

        <div className="mb-3 flex items-center justify-between">
          <VerdictPill status={data.verdict} />
          <span className="text-xs font-medium" style={{ color: "var(--pg-text-muted)" }}>
            Checked on device
          </span>
        </div>

        <Card padding="sm" className="mb-3">
          <div className="break-all text-[15px] font-semibold">{data.title}</div>
          {data.subtitle && (
            <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              {data.subtitle}
            </div>
          )}
        </Card>

        <div
          className="mb-2 text-[11px] font-semibold tracking-wider"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          WHAT WE FOUND
        </div>

        <div className="mb-4 max-h-[240px] space-y-2 overflow-y-auto">
          {data.reasons.map((reason, idx) => (
            <Card key={`${idx}-${reason}`} padding="sm">
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--pg-text)" }}>
                {reason}
              </p>
            </Card>
          ))}
        </div>

        <div className="space-y-2.5">
          {copyPayload && (
            <button type="button" onClick={handleCopy} className="pg-btn-primary w-full gap-2">
              {copied ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.2} />
                  <span>{data.cleanLink ? "Copied clean link" : "Copied details"}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.85} />
                  <span>{data.cleanLink ? "Copy clean link" : "Copy details"}</span>
                </>
              )}
            </button>
          )}

          {data.openUrl && data.verdict === "safe" && (
            <button
              type="button"
              onClick={() => void openExternalUrl(data.openUrl!)}
              className="pg-btn-secondary w-full gap-2"
            >
              <span>Open link</span>
              <ExternalLink className="h-4 w-4" strokeWidth={1.85} />
            </button>
          )}

          {data.onDelete && (
            <button
              type="button"
              onClick={() => {
                data.onDelete?.();
                onClose();
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 text-sm font-semibold"
              style={{ color: "var(--pg-suspicious-fg)" }}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              <span>Delete from history</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full text-sm font-semibold"
            style={{ color: "var(--pg-text-secondary)" }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
