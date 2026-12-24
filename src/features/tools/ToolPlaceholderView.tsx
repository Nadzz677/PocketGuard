import { useState } from "react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import type { ToolId } from "../../types/navigation";
import { TOOLS_CATALOG } from "./toolsCatalog";

interface ToolPlaceholderViewProps {
  toolId: ToolId;
  onBack: () => void;
}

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

  const title = meta?.title ?? "Tool";
  const explainer =
    meta?.explainer ?? "This tool runs locally on your phone with zero ads and zero tracking.";
  const needsInput = catalogTool?.needsInput ?? EXTRA_TOOLS[toolId]?.needsInput ?? false;

  return (
    <div className="mx-auto w-full max-w-[430px] pb-28">
      <TopBar title={title} onBack={onBack} />

      <div className="space-y-3.5 px-5 pt-2">
        <ExplainerBox text={explainer} />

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
          </Card>
        )}

        <Card className="space-y-1.5">
          <div className="text-sm font-semibold">Ready for Phase 2 to Phase 4 engine wiring</div>
          <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
            This screen shell is wired to the PocketGuard navigation and design system. Full
            offline analysis logic will be connected in the upcoming feature phase.
          </p>
        </Card>
      </div>
    </div>
  );
}
