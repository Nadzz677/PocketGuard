export type VerdictStatus = "safe" | "careful" | "suspicious";

interface VerdictPillProps {
  status: VerdictStatus;
  label?: string;
}

const VERDICT_COPY: Record<VerdictStatus, string> = {
  safe: "Safe",
  careful: "Be careful",
  suspicious: "Suspicious",
};

const VERDICT_STYLE: Record<VerdictStatus, { fg: string; bg: string }> = {
  safe: { fg: "var(--pg-safe-fg)", bg: "var(--pg-safe-bg)" },
  careful: { fg: "var(--pg-careful-fg)", bg: "var(--pg-careful-bg)" },
  suspicious: { fg: "var(--pg-suspicious-fg)", bg: "var(--pg-suspicious-bg)" },
};

export function VerdictPill({ status, label }: VerdictPillProps) {
  const style = VERDICT_STYLE[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ backgroundColor: style.bg, color: style.fg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: style.fg }}
        aria-hidden="true"
      />
      {label ?? VERDICT_COPY[status]}
    </span>
  );
}
