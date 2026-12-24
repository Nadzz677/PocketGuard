import { Check, ClipboardX, Shuffle } from "lucide-react";
import { useState } from "react";
import { Card, ExplainerBox, ToggleRow, TopBar, VerdictPill } from "../../components/ui";
import type { ToolId } from "../../types/navigation";
import { TOOLS_CATALOG } from "./toolsCatalog";

interface ToolPlaceholderViewProps {
  toolId: ToolId;
  onBack: () => void;
}

const EMERGENCY_SCENARIOS = [
  "Tapped link",
  "Installed APK",
  "Shared OTP",
  "Shared password",
  "Info leaked",
  "Privacy exposed",
  "Lost phone",
  "Bank scam call",
] as const;

const RECOVERY_STEPS = [
  {
    num: 1,
    tone: "suspicious" as const,
    title: "Disconnect from Wi-Fi & data",
    sub: "Turn on Airplane mode briefly so nothing downloads.",
  },
  {
    num: 2,
    tone: "suspicious" as const,
    title: "Stop and close the page or app",
    sub: "Do not enter passwords, OTPs, or card numbers.",
  },
  {
    num: 3,
    tone: "careful" as const,
    title: "Change passwords on another device",
    sub: "Start with email, banking, and social accounts.",
  },
  {
    num: 4,
    tone: "careful" as const,
    title: "Turn on 2-step login & log out devices",
    sub: "Remove unknown phones in your account settings.",
  },
  {
    num: 5,
    tone: "safe" as const,
    title: "Save screenshots & call your bank",
    sub: "Use the number on the back of your card, never from the message.",
  },
  {
    num: 6,
    tone: "safe" as const,
    title: "Report & watch your accounts",
    sub: "Check bank alerts and emails closely for the next 7 days.",
  },
];

const EXTRA_TOOLS: Record<string, { title: string; explainer: string; needsInput?: boolean }> = {
  "file-inspector": {
    title: "File inspector",
    explainer:
      "Inspect APKs, PDFs, and photos offline. Separates risky metadata like GPS and timestamps from safe metadata, with options to strip and randomize file names.",
  },
  "wifi-checkup": {
    title: "Device & Wi-Fi checkup",
    explainer:
      "A calm 5-point check covering Wi-Fi security, screen lock, USB debugging, OS patch age, and risky app permissions.",
  },
  "message-scam": {
    title: "Message scam check",
    explainer:
      "Paste any suspicious SMS or chat text to spot common urgency tricks, fake bank prompts, and lookalike links offline.",
    needsInput: true,
  },
};

export function ToolPlaceholderView({ toolId, onBack }: ToolPlaceholderViewProps) {
  const catalogTool = TOOLS_CATALOG.find((t) => t.id === toolId);
  const meta = catalogTool ?? EXTRA_TOOLS[toolId];

  const [inputValue, setInputValue] = useState("");
  const [scenario, setScenario] = useState<(typeof EMERGENCY_SCENARIOS)[number]>("Tapped link");
  const [randomFileName, setRandomFileName] = useState("photo_8f2a9c.jpg");
  const [randomizeGps, setRandomizeGps] = useState(false);
  const [breachEnabled, setBreachEnabled] = useState(false);
  const [pwLength, setPwLength] = useState(16);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);

  const title = meta?.title ?? "Tool";
  const explainer =
    meta?.explainer ?? "This tool runs locally on your phone with zero ads and zero tracking.";
  const needsInput = catalogTool?.needsInput ?? EXTRA_TOOLS[toolId]?.needsInput ?? false;

  const generateRandomName = () => {
    const suffix = Math.random().toString(16).slice(2, 8);
    setRandomFileName(`photo_${suffix}.jpg`);
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title={title} onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        {toolId !== "file-inspector" && <ExplainerBox text={explainer} />}

        {/* File Inspector full FigCraft layout */}
        {toolId === "file-inspector" && (
          <>
            <Card className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[15px] font-semibold">IMG_2048.jpg</div>
                <div className="text-xs font-medium text-[#0F766E]">Valid JPEG header</div>
              </div>
              <button type="button" className="text-xs font-semibold text-[#0F766E]">
                Change file
              </button>
            </Card>

            <div className="grid grid-cols-3 gap-2.5">
              <Card padding="sm">
                <div className="text-[15px] font-bold">JPEG</div>
                <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                  Format
                </div>
              </Card>
              <Card padding="sm">
                <div className="text-[15px] font-bold">2.4 MB</div>
                <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                  Size
                </div>
              </Card>
              <Card padding="sm">
                <div className="text-[15px] font-bold" style={{ color: "var(--pg-careful-fg)" }}>
                  3 risky
                </div>
                <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                  Metadata
                </div>
              </Card>
            </div>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-careful-fg)" }}
            >
              RISKY METADATA (3 FOUND)
            </div>
            <Card className="divide-y divide-[#EEF2EF] !py-1">
              {[
                { label: "GPS location", value: "37.7749 N, 122.4194 W · Exact spot", status: "suspicious" as const },
                { label: "Date & time taken", value: "Oct 14, 2026 · 08:42 PM", status: "careful" as const },
                { label: "Camera & owner info", value: "Pixel 8 Pro · Lens serial ID", status: "careful" as const },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold">{row.label}</div>
                    <div className="truncate text-[11.5px]" style={{ color: "var(--pg-text-muted)" }}>
                      {row.value}
                    </div>
                  </div>
                  <VerdictPill status={row.status} label="Risky" />
                </div>
              ))}
            </Card>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-safe-fg)" }}
            >
              SAFE METADATA (2)
            </div>
            <Card className="divide-y divide-[#EEF2EF] !py-1">
              {[
                { label: "Image dimensions", value: "4032 x 3024 px · JPEG" },
                { label: "Color profile", value: "sRGB standard" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 py-3">
                  <div>
                    <div className="text-[13.5px] font-semibold">{row.label}</div>
                    <div className="text-[11.5px]" style={{ color: "var(--pg-text-muted)" }}>
                      {row.value}
                    </div>
                  </div>
                  <VerdictPill status="safe" label="Safe" />
                </div>
              ))}
            </Card>

            <div
              className="pt-1 text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              CLEAN COPY OPTIONS
            </div>
            <Card padding="sm" className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold">Randomize file name</div>
                <div className="truncate text-[11.5px]" style={{ color: "var(--pg-text-muted)" }}>
                  Saves as {randomFileName}
                </div>
              </div>
              <button
                type="button"
                onClick={generateRandomName}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#0F766E] transition-transform active:scale-95"
                style={{
                  backgroundColor: "var(--pg-accent-soft)",
                  border: "1px solid var(--pg-accent-border)",
                }}
              >
                <Shuffle className="h-3.5 w-3.5" strokeWidth={1.85} />
                Randomize
              </button>
            </Card>

            <ToggleRow
              title="Randomize GPS location"
              subtitle="Off strips GPS; on uses generic region"
              checked={randomizeGps}
              onChange={setRandomizeGps}
            />

            <button type="button" className="pg-btn-primary mt-1 w-full">
              Strip risky metadata & save
            </button>
          </>
        )}

        {/* Emergency Playbook (8 scenarios + 6 steps) */}
        {toolId === "emergency-playbook" && (
          <>
            <div
              className="text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              WHAT HAPPENED? (8 SCENARIOS)
            </div>
            <div className="flex flex-wrap gap-2">
              {EMERGENCY_SCENARIOS.map((item) => {
                const active = scenario === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setScenario(item)}
                    className="min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: active ? "var(--pg-charcoal)" : "var(--pg-surface)",
                      color: active ? "#ffffff" : "var(--pg-text)",
                      border: active ? "none" : "1px solid var(--pg-border)",
                    }}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            <div
              className="pt-1 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--pg-suspicious-fg)" }}
            >
              RECOVERY STEPS: {scenario}
            </div>
            <div className="space-y-2.5">
              {RECOVERY_STEPS.map((step) => {
                const badgeBg =
                  step.tone === "suspicious"
                    ? "var(--pg-suspicious-bg)"
                    : step.tone === "careful"
                      ? "var(--pg-careful-bg)"
                      : "var(--pg-accent-soft)";
                const badgeFg =
                  step.tone === "suspicious"
                    ? "var(--pg-suspicious-fg)"
                    : step.tone === "careful"
                      ? "var(--pg-careful-fg)"
                      : "var(--pg-accent)";
                return (
                  <Card key={step.num} padding="sm" className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{ backgroundColor: badgeBg, color: badgeFg }}
                    >
                      {step.num}
                    </span>
                    <div>
                      <div className="text-[13.5px] font-semibold">{step.title}</div>
                      <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
                        {step.sub}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div
              className="rounded-[18px] p-3.5 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--pg-careful-bg)",
                color: "var(--pg-careful-fg)",
                border: "1px solid #F5D991",
              }}
            >
              Watch out for follow-up scams. No real bank or helper will ask you to pay a recovery
              fee or share another code.
            </div>

            <button type="button" className="pg-btn-primary w-full">
              Call bank checklist
            </button>
            <button type="button" className="pg-btn-secondary w-full">
              Clear clipboard
            </button>
          </>
        )}

        {/* System updates (15th tool) */}
        {toolId === "system-updates" && (
          <>
            <div className="flex gap-2.5">
              <div className="flex w-[92px] shrink-0 flex-col items-center justify-center rounded-[20px] bg-[#0F766E] py-3 text-white">
                <span className="text-2xl font-bold">3/5</span>
                <span className="text-[11px] font-semibold text-white/85">Current</span>
              </div>
              <Card padding="sm" className="flex flex-1 flex-col justify-center">
                <div className="text-[15px] font-semibold">2 updates to review</div>
                <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
                  Checked offline on this Android phone.
                </div>
              </Card>
            </div>

            {[
              { title: "Android OS version", sub: "Android 14 (check for newer OS)", status: "careful" as const, label: "Outdated" },
              { title: "Security patch level", sub: "October 2026 patch installed", status: "safe" as const, label: "Latest" },
              { title: "Google Play services", sub: "Installed on device", status: "safe" as const, label: "Latest" },
              { title: "Google Play system update", sub: "Check for recent patch", status: "careful" as const, label: "Check" },
              { title: "Browser & WebView", sub: "Android System WebView current", status: "safe" as const, label: "Latest" },
            ].map((row) => (
              <Card key={row.title} padding="sm" className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{row.title}</div>
                  <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                    {row.sub}
                  </div>
                </div>
                <VerdictPill status={row.status} label={row.label} />
              </Card>
            ))}

            <button type="button" className="pg-btn-primary w-full">
              Open system update settings
            </button>
          </>
        )}

        {/* Password generator */}
        {toolId === "password-generator" && (
          <>
            <Card className="space-y-2">
              <div className="break-all font-mono text-lg font-bold tracking-wide">
                K7#mQ2!pR9$vL4xZ
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#15803D]">• Strong password</span>
                <span className="font-semibold text-[#0F766E]">Local CSPRNG</span>
              </div>
            </Card>
            <Card className="space-y-2">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Length</span>
                <span className="text-[#0F766E]">{pwLength}</span>
              </div>
              <input
                type="range"
                min={8}
                max={32}
                value={pwLength}
                onChange={(e) => setPwLength(Number(e.target.value))}
                className="w-full accent-[#0F766E]"
              />
              <div className="flex justify-between text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                <span>8</span>
                <span>32</span>
              </div>
            </Card>
            <ToggleRow title="Numbers" checked={pwNumbers} onChange={setPwNumbers} />
            <ToggleRow title="Symbols" checked={pwSymbols} onChange={setPwSymbols} />
            <button type="button" className="pg-btn-primary w-full">
              Copy password
            </button>
          </>
        )}

        {/* Password breach check (Default OFF opt-in consent) */}
        {toolId === "password-breach" && (
          <>
            <Card className="space-y-2">
              <span
                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--pg-careful-bg)", color: "var(--pg-careful-fg)" }}
              >
                Optional online
              </span>
              <div className="text-[15px] font-semibold">Your password never leaves your phone</div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                If you opt in, only the first 5 characters of a scrambled code are sent online to
                match against leaked lists.
              </p>
            </Card>
            <ToggleRow
              title="Enable online breach check"
              subtitle="Off by default"
              checked={breachEnabled}
              onChange={setBreachEnabled}
            />
            <input
              type="password"
              disabled={!breachEnabled}
              placeholder="Enter a password to check"
              className="pg-input-well min-h-[50px] w-full px-4 text-sm outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={!breachEnabled}
              className="pg-btn-primary w-full disabled:opacity-40"
            >
              {breachEnabled ? "Check password" : "Turn on check above first"}
            </button>
          </>
        )}

        {/* Clipboard cleaner */}
        {toolId === "clipboard-cleaner" && (
          <>
            <Card className="flex flex-col items-center py-7 text-center">
              <span className="pg-icon-box !h-12 !w-12 !rounded-2xl">
                <ClipboardX className="h-6 w-6" strokeWidth={1.75} />
              </span>
              <div className="mt-3 text-base font-semibold">Ready to clear clipboard</div>
              <p className="mt-1 max-w-[260px] text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Wipes copied text, one-time codes, passwords, and links stored in your clipboard.
              </p>
            </Card>
            <button type="button" className="pg-btn-primary w-full">
              Clear clipboard now
            </button>
          </>
        )}

        {/* Standard recessed input well for all 6 input tools + message scam */}
        {needsInput && (
          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                Input
              </span>
              {inputValue && (
                <button
                  type="button"
                  onClick={() => setInputValue("")}
                  className="text-xs font-semibold"
                  style={{ color: "var(--pg-text-muted)" }}
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={catalogTool?.inputPlaceholder ?? "Paste text or link here..."}
              className="pg-input-well w-full resize-none p-3 text-sm outline-none"
            />
            <button type="button" className="pg-btn-primary w-full">
              Check offline
            </button>
          </Card>
        )}

        {/* Fallback calm card for remaining Phase 3/4 tools */}
        {![
          "file-inspector",
          "emergency-playbook",
          "system-updates",
          "password-generator",
          "password-breach",
          "clipboard-cleaner",
        ].includes(toolId) &&
          !needsInput && (
            <Card className="flex items-start gap-3">
              <span className="pg-icon-box !h-9 !w-9">
                <Check className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <div className="text-sm font-semibold">Local-first UI shell ready</div>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                  Full offline Rust & Android native engine will be connected in Phases 2 to 4.
                </p>
              </div>
            </Card>
          )}
      </div>
    </div>
  );
}
