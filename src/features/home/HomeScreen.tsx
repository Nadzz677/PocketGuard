import {
  ChevronRight,
  FileImage,
  Link2,
  MessageSquareWarning,
  Search,
  Wifi,
} from "lucide-react";
import { useState } from "react";
import { Card, VerdictPill } from "../../components/ui";
import { readFromClipboard, type DeviceCheckupReport, type HistoryEntry } from "../../lib/tauri";
import type { ToolId } from "../../types/navigation";

interface HomeScreenProps {
  history: HistoryEntry[];
  checkup: DeviceCheckupReport;
  onQuickCheck: (value: string) => void;
  onOpenTool: (toolId: ToolId) => void;
  onOpenHistory: () => void;
  onInspectHistoryEntry?: (entry: HistoryEntry) => void;
}

const CORE_TILES: Array<{
  id: ToolId;
  label: string;
  icon: typeof Link2;
  accent: string;
}> = [
  { id: "link-cleaner", label: "Check link", icon: Link2, accent: "#0F766E" },
  { id: "file-inspector", label: "File & photo", icon: FileImage, accent: "#0369A1" },
  { id: "message-scam", label: "Message scam", icon: MessageSquareWarning, accent: "#B45309" },
  { id: "wifi-checkup", label: "Wi-Fi check", icon: Wifi, accent: "#15803D" },
];

export function formatRelativeTime(createdAt: string): string {
  if (!createdAt) return "Recently";
  const iso = createdAt.includes("T") ? createdAt : `${createdAt.replace(" ", "T")}Z`;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return createdAt;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function HomeScreen({
  history,
  checkup,
  onQuickCheck,
  onOpenTool,
  onOpenHistory,
  onInspectHistoryEntry,
}: HomeScreenProps) {
  const [quickInput, setQuickInput] = useState("");
  const recent = history.slice(0, 3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    onQuickCheck(quickInput.trim());
    setQuickInput("");
  };

  const handleQuickPaste = async () => {
    const text = (await readFromClipboard()).trim();
    if (!text) return;
    onQuickCheck(text);
  };

  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-4 px-5">
      <header>
        <h1 className="text-[26px] font-bold tracking-tight">PocketGuard</h1>
      </header>

      <form
        onSubmit={handleSubmit}
        className="pg-card flex min-h-[50px] w-full items-center gap-2.5 rounded-full pl-4 pr-2"
      >
        <Search
          className="h-4 w-4 shrink-0"
          strokeWidth={1.75}
          style={{ color: "var(--pg-text-muted)" }}
          aria-hidden="true"
        />
        <input
          type="text"
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          placeholder="Paste link or message to check"
          aria-label="Paste link or message to check"
          className="w-full bg-transparent text-sm outline-none"
        />
        {quickInput.trim() ? (
          <button
            type="submit"
            className="min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-transform active:scale-95"
            style={{
              backgroundColor: "var(--pg-btn-primary-bg)",
              color: "var(--pg-btn-primary-fg)",
            }}
          >
            Check
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleQuickPaste()}
            className="min-h-[36px] shrink-0 rounded-full px-3 text-xs font-semibold transition-transform active:scale-95"
            style={{ color: "var(--pg-accent)" }}
          >
            Paste
          </button>
        )}
      </form>

      <section className="grid grid-cols-2 gap-3" aria-label="Core checks">
        {CORE_TILES.map(({ id, label, icon: Icon, accent }) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpenTool(id)}
            className="pg-card flex min-h-[104px] flex-col items-start justify-between p-4 text-left transition-transform active:scale-[0.98]"
          >
            <span
              className="pg-icon-box"
              style={{
                color: accent,
                backgroundColor: `color-mix(in srgb, ${accent} 13%, transparent)`,
              }}
            >
              <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold">{label}</span>
          </button>
        ))}
      </section>

      <section className="flex gap-3" aria-label="Phone checkup summary">
        <div className="flex w-[104px] shrink-0 flex-col items-center justify-center rounded-[20px] bg-[#0F766E] p-3 text-white shadow-sm">
          <span className="text-[11px] font-medium text-white/80">Checkup</span>
          <span className="mt-0.5 text-[28px] font-bold leading-none">
            {checkup.passedCount}/{checkup.totalCount}
          </span>
          <span className="mt-1 text-[11px] font-medium text-white/85">Passed</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenTool("wifi-checkup")}
          className="pg-card flex flex-1 flex-col justify-between p-4 text-left transition-transform active:scale-[0.99]"
        >
          <div>
            <div className="text-[15px] font-semibold">Phone checkup</div>
            <div className="mt-0.5 line-clamp-2 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              {checkup.headline}
            </div>
          </div>
          <div
            className="mt-2 inline-flex items-center gap-0.5 text-xs font-semibold"
            style={{ color: "var(--pg-accent)" }}
          >
            Review
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </div>
        </button>
      </section>

      <section className="space-y-2.5" aria-label="Recent checks">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Recent checks</h2>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex min-h-[36px] items-center gap-0.5 text-xs font-semibold"
            style={{ color: "var(--pg-accent)" }}
          >
            See all
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {recent.length === 0 ? (
          <Card className="py-7 text-center">
            <p className="text-sm font-semibold">No recent checks yet</p>
            <p className="mt-1 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Paste a link, scan a QR code, or inspect a file to start.
            </p>
          </Card>
        ) : (
          recent.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onInspectHistoryEntry?.(item)}
              className="pg-card flex w-full items-center justify-between gap-3 p-3.5 text-left transition-transform active:scale-[0.99]"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{item.title}</div>
                <div className="truncate text-xs" style={{ color: "var(--pg-text-muted)" }}>
                  {item.summary} · {formatRelativeTime(item.createdAt)}
                </div>
              </div>
              <VerdictPill status={item.verdict} />
            </button>
          ))
        )}
      </section>
    </div>
  );
}
