import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardX, Link2 } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar } from "../../components/ui";
import { clearClipboard, readFromClipboard } from "../../lib/tauri";

interface ClipboardCleanerViewProps {
  autoClearEnabled: boolean;
  onToggleAutoClear: (enabled: boolean) => void;
  onCheckCopiedText: (value: string) => void;
  onBack: () => void;
}

export function ClipboardCleanerView({
  autoClearEnabled,
  onToggleAutoClear,
  onCheckCopiedText,
  onBack,
}: ClipboardCleanerViewProps) {
  const [status, setStatus] = useState<"idle" | "cleaned" | "empty">("idle");
  const [countdown, setCountdown] = useState<number>(autoClearEnabled ? 60 : 0);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!autoClearEnabled) {
      setCountdown(0);
      return;
    }
    setCountdown(60);
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void clearClipboard().then(() => {
            setStatus("cleaned");
            setFeedback("Clipboard cleared automatically after 60 seconds.");
          });
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [autoClearEnabled]);

  const handleClearNow = async () => {
    const ok = await clearClipboard();
    if (ok) {
      setStatus("cleaned");
      setFeedback("Clipboard wiped clean. Copied passwords or codes are gone.");
    } else {
      setFeedback("Could not access the clipboard right now.");
    }
  };

  const handleCheckCopiedLink = async () => {
    const text = (await readFromClipboard()).trim();
    if (!text) {
      setStatus("empty");
      setFeedback("Clipboard is currently empty.");
      return;
    }
    onCheckCopiedText(text);
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Clipboard cleaner" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Passwords and one-time codes stay in your phone's clipboard after you copy them. This wipes it clean so other apps cannot read them." />

        <Card className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor:
                status === "cleaned" ? "var(--pg-safe-bg)" : "rgba(190, 18, 60, 0.12)",
              color: status === "cleaned" ? "var(--pg-safe-fg)" : "#BE123C",
            }}
          >
            {status === "cleaned" ? (
              <CheckCircle2 size={24} strokeWidth={1.75} />
            ) : (
              <ClipboardX size={24} strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">
              {status === "cleaned"
                ? "Clipboard is clean"
                : status === "empty"
                  ? "Nothing in clipboard"
                  : "Private clipboard ready"}
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
              PocketGuard never displays your copied passwords on screen.
            </p>
          </div>
        </Card>

        <ToggleRow
          title="Auto-clear after 60s"
          subtitle={
            autoClearEnabled
              ? `Next automatic wipe in ${countdown}s while this screen is open.`
              : "Automatically wipe your clipboard after 60 seconds."
          }
          checked={autoClearEnabled}
          onChange={onToggleAutoClear}
        />

        {feedback && (
          <div
            className="rounded-2xl p-3 text-xs font-medium"
            style={{
              backgroundColor: "var(--pg-safe-bg)",
              color: "var(--pg-safe-fg)",
            }}
          >
            {feedback}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleClearNow()}
          className="pg-btn-primary w-full"
        >
          Clear clipboard now
        </button>

        <button
          type="button"
          onClick={() => void handleCheckCopiedLink()}
          className="pg-btn-secondary inline-flex w-full items-center justify-center gap-2"
        >
          <Link2 size={16} strokeWidth={1.75} />
          Check copied link or message
        </button>
      </div>
    </div>
  );
}
