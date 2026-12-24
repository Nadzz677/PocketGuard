import { Check, Link2, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { Card } from "../../components/ui";

interface OnboardingFlowProps {
  onFinish: () => void;
}

const SLIDES = [
  {
    id: "welcome",
    title: "Welcome to PocketGuard",
    description:
      "A quiet, free helper that checks links, QR codes, files, and messages before you tap.",
    badge: "Free forever · Works offline",
  },
  {
    id: "links",
    title: "Check before you tap",
    description:
      "Spot fake links, preview QR codes safely, check downloads, and flag scam texts.",
    badge: "paypa1-verify.co/login · Be careful",
  },
  {
    id: "tools",
    title: "15 everyday tools",
    description:
      "Clean tracking links, watermark ID photos, hide sensitive numbers, check Android updates, and make strong passwords.",
    badge: "15 offline-first tools included",
  },
  {
    id: "privacy",
    title: "No sneaky stuff",
    description:
      "Everything stays on your phone by default. Optional online checks stay off unless you switch them on.",
    badge: "No ads · No tracking · No account",
  },
] as const;

export function OnboardingFlow({ onFinish }: OnboardingFlowProps) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-between px-6 pb-8 pt-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onFinish}
          className="min-h-[44px] px-2 text-sm font-semibold"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          Skip
        </button>
      </div>

      <div className="my-auto flex flex-col items-center text-center">
        <div
          className="mb-8 flex h-44 w-44 items-center justify-center rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(15,118,110,0.16) 0%, rgba(15,118,110,0.03) 65%, transparent 100%)",
          }}
        >
          {index === 0 ? (
            <div className="flex h-24 w-24 -rotate-3 items-center justify-center rounded-[26px] bg-[#18201E] text-white shadow-xl">
              <span className="relative text-5xl font-bold tracking-tight">
                P
                <span className="absolute right-2.5 top-4 h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
              </span>
            </div>
          ) : index === 1 ? (
            <Card className="w-56 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                <Link2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Safe preview
              </div>
              <div className="mt-1.5 text-sm font-semibold">paypa1-verify.co/login</div>
              <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Uses 1 instead of l in paypal.com
              </div>
            </Card>
          ) : index === 2 ? (
            <div className="pg-icon-box !h-20 !w-20 !rounded-3xl shadow-md">
              <Sparkles className="h-9 w-9" strokeWidth={1.75} aria-hidden="true" />
            </div>
          ) : (
            <Card className="w-56 space-y-2 text-left text-xs font-medium">
              {["No ads or popups", "No tracking or analytics", "No account needed"].map((line) => (
                <div key={line} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#0F766E]" strokeWidth={2} aria-hidden="true" />
                  <span>{line}</span>
                </div>
              ))}
            </Card>
          )}
        </div>

        <span
          className="mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: "var(--pg-accent-soft)",
            color: "var(--pg-accent)",
          }}
        >
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          {slide.badge}
        </span>

        <h1 className="text-[26px] font-bold tracking-tight">{slide.title}</h1>
        <p
          className="mt-2.5 max-w-[310px] text-[14px] leading-relaxed"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          {slide.description}
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex justify-center gap-2" aria-label="Onboarding progress">
          {SLIDES.map((item, idx) => (
            <span
              key={item.id}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: idx === index ? "22px" : "6px",
                backgroundColor: idx === index ? "var(--pg-charcoal)" : "var(--pg-input-border)",
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => (isLast ? onFinish() : setIndex((prev) => prev + 1))}
          className="pg-btn-primary w-full"
        >
          {isLast ? "Get Started" : "Next"}
        </button>
      </div>
    </div>
  );
}
