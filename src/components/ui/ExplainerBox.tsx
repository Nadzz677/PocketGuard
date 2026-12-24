import { Info } from "lucide-react";

interface ExplainerBoxProps {
  title?: string;
  text: string;
}

export function ExplainerBox({ title = "In simple words", text }: ExplainerBoxProps) {
  return (
    <section className="pg-explainer px-4 py-3.5">
      <div className="mb-1.5 flex items-center gap-2">
        <Info
          className="h-4 w-4 shrink-0"
          strokeWidth={1.8}
          style={{ color: "var(--pg-accent)" }}
          aria-hidden="true"
        />
        <span
          className="text-xs font-semibold tracking-tight"
          style={{ color: "var(--pg-accent)" }}
        >
          {title}
        </span>
      </div>
      <p className="text-[13px] leading-[1.45]">{text}</p>
    </section>
  );
}
