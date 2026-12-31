import {
  BadgeCheck,
  Check,
  EyeOff,
  KeyRound,
  Link2,
  ScanLine,
} from "lucide-react";
import { useRef, useState } from "react";
import { VerdictPill } from "../../components/ui";

interface OnboardingFlowProps {
  onFinish: () => void;
}

const SLIDES = [
  {
    id: "welcome",
    title: "Welcome to PocketGuard",
    description:
      "A quiet, free helper that checks links, QR codes, files, and messages before you tap.",
  },
  {
    id: "links",
    title: "Check before you tap",
    description:
      "Spot fake links, preview QR codes safely, check downloads, and flag scam texts.",
  },
  {
    id: "tools",
    title: "18 everyday tools",
    description:
      "Clean tracking links, inspect photos & APKs, watermark IDs, hide sensitive numbers, check Android updates, and make strong passwords.",
  },
  {
    id: "privacy",
    title: "No sneaky stuff",
    description:
      "Everything stays on your phone by default. Optional online checks stay off unless you switch them on.",
  },
] as const;

export function OnboardingFlow({ onFinish }: OnboardingFlowProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [exiting, setExiting] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const goToSlide = (target: number) => {
    if (target < 0 || target >= SLIDES.length || target === index) return;
    setDirection(target > index ? "forward" : "back");
    setIndex(target);
  };

  const triggerExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 240);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0 && index < SLIDES.length - 1) {
      goToSlide(index + 1);
    } else if (delta > 0 && index > 0) {
      goToSlide(index - 1);
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`pg-force-light pg-safe-top mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-between px-6 pb-8 ${
        exiting ? "pg-tour-zoom-out" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        {index > 0 ? (
          <button
            type="button"
            onClick={() => goToSlide(index - 1)}
            className="min-h-[44px] px-2 text-sm font-semibold"
            style={{ color: "var(--pg-text-secondary)" }}
          >
            Back
          </button>
        ) : (
          <span className="h-[44px]" />
        )}
        <button
          type="button"
          onClick={triggerExit}
          className="min-h-[44px] px-2 text-sm font-semibold"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          Skip
        </button>
      </div>

      <div
        key={slide.id}
        className={`${
          direction === "forward" ? "pg-slide-forward" : "pg-slide-back"
        } my-auto flex flex-col items-center text-center`}
      >
        <div className="relative mb-8 flex h-[280px] w-full max-w-[330px] items-center justify-center">
          <div
            className="pg-orbit-ring pointer-events-none absolute h-[250px] w-[250px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(153,246,228,0.28) 0%, rgba(204,251,241,0.10) 55%, transparent 75%)",
            }}
          />
          <div
            className="pg-orbit-ring pointer-events-none absolute h-[244px] w-[244px] rounded-full"
            style={{ border: "1px solid rgba(15, 118, 110, 0.10)" }}
          />
          <div
            className="pg-orbit-ring pointer-events-none absolute h-[182px] w-[182px] rounded-full"
            style={{ border: "1px solid rgba(15, 118, 110, 0.14)" }}
          />

          <span className="pointer-events-none absolute right-9 top-9 h-2 w-2 rounded-full bg-[#0F766E]/25" />
          <span className="pointer-events-none absolute bottom-12 left-9 h-2 w-2 rounded-full bg-[#15803D]/25" />

          {index === 0 && (
            <>
              <div className="pg-float-a flex h-[92px] w-[92px] items-center justify-center rounded-[26px] bg-[#18201E] text-white shadow-2xl">
                <span className="relative text-[48px] font-bold leading-none tracking-tight">
                  P
                  <span className="absolute right-[9px] top-[15px] h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
                </span>
              </div>

              <div
                className="pg-float-b absolute left-3 top-11 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-md backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(255,255,255,0.88)",
                  border: "1px solid rgba(255,255,255,0.95)",
                  color: "#18201E",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                Free forever
              </div>

              <div
                className="pg-float-c absolute bottom-10 right-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-md backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(255,255,255,0.88)",
                  border: "1px solid rgba(255,255,255,0.95)",
                  color: "#18201E",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
                Works offline
              </div>
            </>
          )}

          {index === 1 && (
            <>
              <div className="pg-float-b absolute right-4 top-6 flex h-[108px] w-[108px] flex-col items-center justify-center gap-1.5 rounded-[20px] bg-[#18201E] p-3 text-white shadow-xl">
                <ScanLine className="h-9 w-9 text-[#2DD4BF]" strokeWidth={1.75} />
                <span className="text-[10px] font-medium text-white/85">Safe QR preview</span>
              </div>

              <div
                className="pg-float-a relative z-10 mt-10 w-[264px] rounded-[22px] p-4 text-left shadow-xl backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(255,255,255,0.94)",
                  border: "1px solid rgba(255,255,255,0.98)",
                  color: "#18201E",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="pg-icon-box !h-9 !w-9">
                    <Link2 className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold">
                      paypa1-verify.co/login
                    </div>
                    <div className="text-[11px] text-[#5B6B64]">
                      Uses 1 instead of l in paypal.com
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 text-[11px] text-[#6B7875]">
                  3 tracking tags stripped before opening
                </div>
              </div>

              <div className="pg-float-c absolute bottom-7 right-6 z-20">
                <VerdictPill status="careful" />
              </div>
            </>
          )}

          {index === 2 && (
            <div className="grid grid-cols-2 gap-3 px-2">
              {[
                { label: "Link cleaner", icon: Link2, fg: "#0F766E", bg: "#E6F2F0", cls: "pg-float-a" },
                { label: "ID watermark", icon: BadgeCheck, fg: "#15803D", bg: "#DCFCE7", cls: "pg-float-b mt-3" },
                { label: "Redact text", icon: EyeOff, fg: "#6D28D9", bg: "#F3E8FF", cls: "pg-float-c -mt-1" },
                { label: "Passwords", icon: KeyRound, fg: "#0369A1", bg: "#E0F2FE", cls: "pg-float-a mt-2" },
              ].map(({ label, icon: Icon, fg, bg, cls }) => (
                <div
                  key={label}
                  className={`${cls} flex w-[134px] flex-col items-start gap-2.5 rounded-[20px] p-3.5 text-left shadow-lg backdrop-blur-md`}
                  style={{
                    backgroundColor: "rgba(255,255,255,0.93)",
                    border: "1px solid rgba(255,255,255,0.98)",
                    color: "#18201E",
                  }}
                >
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: bg, color: fg }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="text-[13px] font-semibold">{label}</span>
                </div>
              ))}
            </div>
          )}

          {index === 3 && (
            <>
              <div
                className="pg-float-b absolute right-6 top-9 z-10 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold text-[#0F766E] shadow-sm backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(230,242,240,0.9)",
                  border: "1px solid rgba(255,255,255,0.95)",
                }}
              >
                Local first
              </div>

              <div
                className="pg-float-a w-[262px] divide-y divide-[#EEF2EF] rounded-[24px] px-4 py-2 text-left shadow-xl backdrop-blur-md"
                style={{
                  backgroundColor: "rgba(255,255,255,0.94)",
                  border: "1px solid rgba(255,255,255,0.98)",
                  color: "#18201E",
                }}
              >
                {[
                  "No ads or popups",
                  "No tracking or analytics",
                  "No account needed",
                  "No hidden uploads",
                ].map((line) => (
                  <div
                    key={line}
                    className="flex items-center gap-2.5 py-2.5 text-[13px] font-semibold"
                  >
                    <Check className="h-4 w-4 text-[#0F766E]" strokeWidth={2.2} />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <h1 className="text-[26px] font-bold tracking-tight">{slide.title}</h1>
        <p
          className="mt-2.5 max-w-[310px] text-[14px] leading-relaxed"
          style={{ color: "var(--pg-text-secondary)" }}
        >
          {slide.description}
        </p>
      </div>

      <div className="space-y-5 pb-2">
        <div className="flex justify-center gap-2" aria-label="Onboarding progress">
          {SLIDES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => goToSlide(idx)}
              className="h-1.5 rounded-full transition-all duration-200"
              style={{
                width: idx === index ? "22px" : "6px",
                backgroundColor: idx === index ? "var(--pg-charcoal)" : "var(--pg-input-border)",
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => (isLast ? triggerExit() : goToSlide(index + 1))}
          className="pg-btn-primary w-full"
        >
          {isLast ? "Get Started" : "Next"}
        </button>
      </div>
    </div>
  );
}
