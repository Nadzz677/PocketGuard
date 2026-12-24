interface ToggleRowProps {
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export function ToggleRow({ title, subtitle, checked, onChange }: ToggleRowProps) {
  return (
    <div className="pg-card flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0">
        <div className="text-[14.5px] font-semibold leading-snug">{title}</div>
        {subtitle && (
          <div className="mt-0.5 text-xs leading-snug" style={{ color: "var(--pg-text-muted)" }}>
            {subtitle}
          </div>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full p-[3px] transition-colors"
        style={{
          backgroundColor: checked ? "var(--pg-accent)" : "var(--pg-switch-off)",
        }}
      >
        <span
          className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
