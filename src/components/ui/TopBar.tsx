import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

interface TopBarProps {
  title: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
}

export function TopBar({ title, onBack, rightSlot }: TopBarProps) {
  return (
    <header className="pg-safe-top flex items-center justify-between gap-3 px-5 pb-2">
      <div className="flex min-w-0 items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="pg-card flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95"
            style={{ color: "var(--pg-text)" }}
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        <h1 className="truncate text-[19px] font-semibold tracking-tight">{title}</h1>
      </div>
      {rightSlot}
    </header>
  );
}
