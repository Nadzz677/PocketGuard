import {
  ChevronRight,
  FileImage,
  Link2,
  MessageSquareWarning,
  Search,
  Shield,
  Wifi,
} from "lucide-react";
import { Card, VerdictPill } from "../../components/ui";
import type { ToolId } from "../../types/navigation";

interface HomeScreenProps {
  onOpenTool: (toolId: ToolId) => void;
  onOpenHistory: () => void;
}

const CORE_TILES: Array<{ id: ToolId; label: string; icon: typeof Link2 }> = [
  { id: "link-cleaner", label: "Check link", icon: Link2 },
  { id: "file-inspector", label: "File & photo", icon: FileImage },
  { id: "message-scam", label: "Message scam", icon: MessageSquareWarning },
  { id: "wifi-checkup", label: "Wi-Fi check", icon: Wifi },
];

export function HomeScreen({ onOpenTool, onOpenHistory }: HomeScreenProps) {
  return (
    <div className="pg-safe-top pg-safe-bottom-scroll mx-auto w-full max-w-[430px] space-y-4 px-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">PocketGuard</h1>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" aria-hidden="true" />
            Offline check ready
          </div>
        </div>
        <div className="pg-card flex h-11 w-11 items-center justify-center rounded-full">
          <Shield className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
      </header>

      <button
        type="button"
        onClick={() => onOpenTool("link-cleaner")}
        className="pg-card flex min-h-[48px] w-full items-center gap-3 rounded-full px-4 text-left text-sm"
        style={{ color: "var(--pg-text-muted)" }}
      >
        <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Paste link or message to check</span>
      </button>

      <section className="grid grid-cols-2 gap-3" aria-label="Core checks">
        {CORE_TILES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpenTool(id)}
            className="pg-card flex min-h-[104px] flex-col items-start justify-between p-4 text-left transition-transform active:scale-[0.98]"
          >
            <span className="pg-icon-box">
              <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold">{label}</span>
          </button>
        ))}
      </section>

      <section className="flex gap-3" aria-label="Phone checkup summary">
        <div className="flex w-[104px] shrink-0 flex-col items-center justify-center rounded-[20px] bg-[#0F766E] p-3 text-white shadow-sm">
          <span className="text-[11px] font-medium text-white/80">Checkup</span>
          <span className="mt-0.5 text-[28px] font-bold leading-none">4/5</span>
          <span className="mt-1 text-[11px] font-medium text-white/85">Passed</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenTool("wifi-checkup")}
          className="pg-card flex flex-1 flex-col justify-between p-4 text-left"
        >
          <div>
            <div className="text-[15px] font-semibold">Phone checkup</div>
            <div className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              USB debugging is on.
            </div>
          </div>
          <div className="mt-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#0F766E]">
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
            className="inline-flex min-h-[36px] items-center gap-0.5 text-xs font-semibold text-[#0F766E]"
          >
            See all
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <Card padding="sm" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">paypa1-verify.co/login</div>
            <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Link, sample preview
            </div>
          </div>
          <VerdictPill status="careful" />
        </Card>

        <Card padding="sm" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">IMG_2048.jpg</div>
            <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Photo cleaned, sample preview
            </div>
          </div>
          <VerdictPill status="safe" />
        </Card>
      </section>
    </div>
  );
}
