export type VerdictStatus = "safe" | "careful" | "suspicious";

interface VerdictPillProps {
  status: VerdictStatus;
  label?: string;
  compact?: boolean;
}

const VERDICT_COPY: Record<VerdictStatus, string> = {
  safe: "Safe",
  careful: "Be careful",
  suspicious: "Suspicious",
};

const VERDICT_COMPACT_COPY: Record<VerdictStatus, string> = {
  safe: "Safe",
  careful: "Careful",
  suspicious: "Suspicious",
};

const VERDICT_STYLE: Record<VerdictStatus, { fg: string; bg: string }> = {
  safe: { fg: "var(--pg-safe-fg)", bg: "var(--pg-safe-bg)" },
  careful: { fg: "var(--pg-careful-fg)", bg: "var(--pg-careful-bg)" },
  suspicious: { fg: "var(--pg-suspicious-fg)", bg: "var(--pg-suspicious-bg)" },
};

export function VerdictPill({ status, label, compact = false }: VerdictPillProps) {
  const style = VERDICT_STYLE[status];
  const resolvedLabel = label ?? (compact ? VERDICT_COMPACT_COPY[status] : VERDICT_COPY[status]);

  if (compact) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-none"
        style={{ backgroundColor: style.bg, color: style.fg }}
      >
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: style.fg }}
          aria-hidden="true"
        />
        <span>{resolvedLabel}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none"
      style={{ backgroundColor: style.bg, color: style.fg }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.fg }}
        aria-hidden="true"
      />
      <span>{resolvedLabel}</span>
    </span>
  );
}
