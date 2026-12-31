import { ChevronRight, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Card } from "../../components/ui";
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
  const [query, setQuery] = useState("");

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchesQuery = (tool: ToolDefinition) => {
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.subtitle.toLowerCase().includes(q) ||
        (tool.keywords?.some((kw) => kw.toLowerCase().includes(q)) ?? false)
      );
    };

    return SECTIONS.filter((sec) => filter === "all" || filter === sec.id)
      .map((sec) => ({
        ...sec,
        tools: TOOLS_CATALOG.filter((t) => t.section === sec.id && matchesQuery(t)),
      }))
      .filter((sec) => sec.tools.length > 0);
  }, [filter, query]);

  const renderToolRow = (tool: ToolDefinition) => {
    const Icon = tool.icon;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onOpenTool(tool.id)}
        className="pg-card flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center"
            style={{ color: tool.accent }}
          >
            <Icon className="h-[23px] w-[23px]" strokeWidth={2.05} aria-hidden="true" />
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
          {TOOLS_CATALOG.length} offline-first tools to check, clean, and protect your phone.
        </p>

        <div className="pg-input-well mt-3.5 flex min-h-[44px] items-center gap-2.5 px-3.5">
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (e.g. GPS, APK, OTP, DNS)..."
            aria-label="Search tools"
            className="w-full bg-transparent text-sm outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              style={{ color: "var(--pg-text-muted)" }}
            >
              <X className="h-4 w-4" strokeWidth={1.85} />
            </button>
          )}
        </div>

        <div className="mt-3 flex gap-2" role="tablist" aria-label="Tool categories">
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

      {visibleSections.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="text-sm font-semibold">No tools match "{query}"</p>
          <p className="mt-1 text-xs" style={{ color: "var(--pg-text-muted)" }}>
            Try searching for links, photo, APK, password, or DNS.
          </p>
        </Card>
      ) : (
        visibleSections.map((sec) => (
          <section key={sec.id} className="space-y-2.5">
            <h2
              className="text-[11px] font-semibold tracking-wider"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              {sec.title}
            </h2>
            <div className="space-y-2.5">{sec.tools.map(renderToolRow)}</div>
          </section>
        ))
      )}
    </div>
  );
}
