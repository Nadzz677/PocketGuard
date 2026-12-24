import { Clock, Home, LayoutGrid, ScanLine, Settings } from "lucide-react";

export type NavTab = "home" | "tools" | "history" | "settings";

interface BottomPillNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onScan: () => void;
}

const LEFT_TABS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: "home", label: "Home", icon: Home },
  { id: "tools", label: "Tools", icon: LayoutGrid },
];

const RIGHT_TABS: Array<{ id: NavTab; label: string; icon: typeof Clock }> = [
  { id: "history", label: "History", icon: Clock },
  { id: "settings", label: "Settings", icon: Settings },
];

const TAB_SLOT_INDEX: Record<NavTab, number> = {
  home: 0,
  tools: 1,
  history: 3,
  settings: 4,
};

export function BottomPillNav({ activeTab, onSelectTab, onScan }: BottomPillNavProps) {
  const activeSlot = TAB_SLOT_INDEX[activeTab];

  const renderTab = ({ id, label, icon: Icon }: { id: NavTab; label: string; icon: typeof Home }) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectTab(id)}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={`relative z-10 flex h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200 active:scale-95 ${
          active ? "text-[#18201E]" : "text-white/75 hover:text-white"
        }`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
        <span className="text-[10px] font-semibold leading-none tracking-tight">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="pg-safe-nav-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pt-2"
    >
      <div
        className="pointer-events-auto relative flex h-[66px] w-full max-w-[358px] items-center rounded-[33px] px-2 backdrop-blur-md transition-colors duration-250"
        style={{
          backgroundColor: "var(--pg-charcoal-glass)",
          border: "1px solid var(--pg-charcoal-rim)",
          boxShadow: "var(--pg-shadow-nav)",
        }}
      >
        <div className="relative grid h-[48px] w-full grid-cols-5 items-center">
          {/* GPU-composited sliding active pill: zero width/layout shifts */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/5 px-0.5 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{
              transform: `translate3d(${activeSlot * 100}%, 0, 0)`,
            }}
          >
            <span className="block h-full w-full rounded-full bg-white shadow-xs" />
          </span>

          {LEFT_TABS.map(renderTab)}

          <div className="relative flex h-full items-center justify-center">
            <button
              type="button"
              onClick={onScan}
              aria-label="Scan QR code"
              className="absolute -top-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E] text-white transition-transform duration-150 active:scale-95"
              style={{
                border: "4px solid var(--pg-canvas)",
                boxShadow: "0 8px 20px rgba(15, 118, 110, 0.34)",
              }}
            >
              <ScanLine className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>

          {RIGHT_TABS.map(renderTab)}
        </div>
      </div>
    </nav>
  );
}
