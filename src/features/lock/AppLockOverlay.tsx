import { Fingerprint, Lock } from "lucide-react";

interface AppLockOverlayProps {
  open: boolean;
  error?: string | null;
  onUnlock: () => void;
}

export function AppLockOverlay({ open, error, onUnlock }: AppLockOverlayProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unlock PocketGuard"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-16 text-center"
      style={{
        backgroundColor: "var(--pg-canvas)",
        backgroundImage: "var(--pg-canvas-gradient)",
      }}
    >
      <div className="pt-8">
        <div className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-[22px] bg-[#18201E] text-white shadow-xl">
          <span className="relative text-[40px] font-bold leading-none tracking-tight">
            P
            <span className="absolute right-[7px] top-[12px] h-2 w-2 rounded-full bg-[#2DD4BF]" />
          </span>
        </div>
      </div>

      <div className="max-w-[300px] space-y-2.5">
        <div
          className="mx-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ backgroundColor: "var(--pg-accent-soft)", color: "var(--pg-accent)" }}
        >
          <Lock size={13} strokeWidth={2} aria-hidden="true" />
          App lock enabled
        </div>
        <h1 className="text-2xl font-bold tracking-tight">PocketGuard is locked</h1>
        <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
          Verify with your fingerprint, face, or phone PIN to open your checks.
        </p>
        {error && (
          <p className="pt-1 text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
            {error}
          </p>
        )}
      </div>

      <div className="w-full max-w-[320px] pb-4">
        <button type="button" onClick={onUnlock} className="pg-btn-primary w-full gap-2">
          <Fingerprint size={18} strokeWidth={2} aria-hidden="true" />
          Unlock PocketGuard
        </button>
      </div>
    </div>
  );
}
