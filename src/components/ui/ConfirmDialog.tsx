import { LogOut } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  cancelLabel?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  cancelLabel = "Cancel",
  confirmLabel = "Confirm",
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pg-confirm-title"
      className="pg-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#18201E]/45 px-5 backdrop-blur-xs"
    >
      <div
        className="pg-modal-card w-full max-w-[350px] rounded-[28px] p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--pg-surface)",
          border: "1px solid var(--pg-border)",
        }}
      >
        <div className="flex items-center gap-3">
          {destructive && (
            <LogOut
              className="h-5 w-5 shrink-0"
              strokeWidth={2}
              style={{ color: "var(--pg-suspicious-fg)" }}
              aria-hidden="true"
            />
          )}
          <h2
            id="pg-confirm-title"
            className="text-xl font-semibold tracking-tight"
            style={{ color: destructive ? "var(--pg-suspicious-fg)" : "var(--pg-text)" }}
          >
            {title}
          </h2>
        </div>

        <hr className="my-4 border-0 border-t" style={{ borderColor: "var(--pg-border)" }} />

        <p className="text-[14px] leading-relaxed" style={{ color: "var(--pg-text)" }}>
          {message}
        </p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[50px] min-w-[92px] rounded-2xl px-4 text-[15px] font-semibold transition-transform active:scale-95"
            style={{
              backgroundColor: "var(--pg-surface)",
              border: "1px solid var(--pg-input-border)",
              color: "var(--pg-text)",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[50px] flex-1 rounded-2xl px-4 text-[15px] font-semibold text-white transition-transform active:scale-95"
            style={{
              backgroundColor: destructive ? "var(--pg-suspicious-fg)" : "var(--pg-charcoal)",
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
