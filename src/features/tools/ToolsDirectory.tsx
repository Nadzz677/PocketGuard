import { ChevronRight } from "lucide-react";
import { useState } from "react";
import type { ToolCategory, ToolId } from "../../types/navigation";
import { TOOLS_CATALOG, type ToolDefinition } from "./toolsCatalog";

interface ToolsDirectoryProps {
  onOpenTool: (toolId: ToolId) => void;
}

const FILTER_PILLS: Array<{ id: ToolCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "links", label: "Links" },
  { id: "files", label: "Files" },
  { id: "phone", label: "Phone" },
];

const SECTIONS: Array<{ id: Exclude<ToolCategory, "all">; title: string }> = [
  { id: "links", title: "LINKS & MESSAGES" },
  { id: "files", title: "FILES & PRIVACY" },
  { id: "phone", title: "PHONE & ACCOUNTS" },
];

export function ToolsDirectory({ onOpenTool }: ToolsDirectoryProps) {
  const [filter, setFilter] = useState<ToolCategory>("all");

  const visibleSections = SECTIONS.filter((sec) => filter === "all" || filter === sec.id);

  const renderToolRow = (tool: ToolDefinition) => {
    const Icon = tool.icon;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onOpenTool(tool.id)}
        className="pg-card flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="pg-icon-box"
            style={{
              color: tool.accent,
              backgroundColor: `color-mix(in srgb, ${tool.accent} 13%, transparent)`,
            }}
          >
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-semibold">{tool.title}</div>
            <div className="truncate text-xs" style={{ color: "var(--pg-text-muted)" }}>
              {tool.subtitle}
            </div>
            {tool.optionalOnline && (
              <span
                className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{
                  backgroundColor: "var(--pg-careful-bg)",
                  color: "var(--pg-careful-fg)",
                }}
              >
                Optional online
              </span>
            )}
          </div>
        </div>
        <ChevronRight
          className="h-4 w-4 shrink-0"
          strokeWidth={1.75}
          style={{ color: "var(--pg-text-muted)" }}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-5 px-5">
      <header>
        <h1 className="text-[26px] font-bold tracking-tight">Tools</h1>
        <p className="mt-1 text-[13px]" style={{ color: "var(--pg-text-secondary)" }}>
          15 offline-first tools to check, clean, and protect your phone.
        </p>

        <div className="mt-3.5 flex gap-2" role="tablist" aria-label="Tool categories">
          {FILTER_PILLS.map((pill) => {
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(pill.id)}
                className="min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                  color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  border: active ? "none" : "1px solid var(--pg-border)",
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </header>

      {visibleSections.map((sec) => {
        const tools = TOOLS_CATALOG.filter((t) => t.section === sec.id);
        return (
          <section key={sec.id} className="space-y-2.5">
            <h2
              className="text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              {sec.title}
            </h2>
            <div className="space-y-2.5">{tools.map(renderToolRow)}</div>
          </section>
        );
      })}
    </div>
  );
}
