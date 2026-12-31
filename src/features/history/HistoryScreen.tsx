import { Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, ConfirmDialog, VerdictPill } from "../../components/ui";
import type { HistoryEntry } from "../../lib/tauri";
import { formatRelativeTime } from "../home/HomeScreen";

interface HistoryScreenProps {
  entries: HistoryEntry[];
  onClearHistory: () => void;
  onSelectEntry?: (entry: HistoryEntry) => void;
}

const FILTERS = ["All", "Links", "QR", "Files", "Messages"] as const;

type DateGroup = "TODAY" | "YESTERDAY" | "EARLIER";

function resolveDateGroup(createdAt: string): DateGroup {
  if (!createdAt) return "TODAY";
  const iso = createdAt.includes("T") ? createdAt : `${createdAt.replace(" ", "T")}Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "TODAY";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const entryMs = parsed.getTime();

  if (entryMs >= startOfToday) return "TODAY";
  if (entryMs >= startOfYesterday) return "YESTERDAY";
  return "EARLIER";
}

export function HistoryScreen({
  entries,
  onClearHistory,
  onSelectEntry,
}: HistoryScreenProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>("All");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { filteredCount, groups } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = entries.filter((item) => {
      const matchFilter =
        activeFilter === "All" || item.category.toLowerCase() === activeFilter.toLowerCase();
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });

    const grouped = (["TODAY", "YESTERDAY", "EARLIER"] as DateGroup[])
      .map((label) => ({
        label,
        items: filtered.filter((entry) => resolveDateGroup(entry.createdAt) === label),
      }))
      .filter((g) => g.items.length > 0);

    return { filteredCount: filtered.length, groups: grouped };
  }, [entries, activeFilter, query]);

  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-4 px-5">
      <header className="flex items-center justify-between">
        <h1 className="text-[26px] font-bold tracking-tight">History</h1>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold"
            style={{ color: "var(--pg-suspicious-fg)" }}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Clear history
          </button>
        )}
      </header>

      <div className="pg-input-well flex min-h-[46px] items-center gap-2.5 px-3.5">
        <Search className="h-4 w-4 shrink-0" style={{ color: "var(--pg-text-muted)" }} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search past checks..."
          aria-label="Search past checks"
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      <div className="pg-no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {FILTERS.map((filter) => {
          const active = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className="min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                border: active ? "none" : "1px solid var(--pg-border)",
              }}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {filteredCount === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-sm font-semibold">
            {entries.length === 0 ? "No saved checks yet" : "No matching checks"}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--pg-text-muted)" }}>
            {entries.length === 0
              ? "Checks you run stay strictly on this phone."
              : "Try another search word or switch back to All."}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <h2
                className="px-1 text-[11px] font-semibold tracking-wider"
                style={{ color: "var(--pg-text-secondary)" }}
              >
                {group.label}
              </h2>
              <div className="space-y-2.5">
                {group.items.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelectEntry?.(entry)}
                    className="pg-card flex w-full items-center justify-between gap-3 p-3.5 text-left transition-transform active:scale-[0.99]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{entry.title}</div>
                      <div className="truncate text-xs" style={{ color: "var(--pg-text-muted)" }}>
                        {entry.summary}
                      </div>
                      <div className="mt-0.5 text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                        {entry.category.toUpperCase()} · {formatRelativeTime(entry.createdAt)}
                      </div>
                    </div>
                    <VerdictPill status={entry.verdict} compact />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Clear check history?"
        message="This removes all past checks stored on this phone."
        cancelLabel="Keep"
        confirmLabel="Clear"
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          onClearHistory();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
