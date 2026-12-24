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

export function BottomPillNav({ activeTab, onSelectTab, onScan }: BottomPillNavProps) {
  const renderTab = ({ id, label, icon: Icon }: { id: NavTab; label: string; icon: typeof Home }) => {
    const active = activeTab === id;
    return (
      <div key={id} className="flex items-center justify-center">
        <button
          type="button"
          onClick={() => onSelectTab(id)}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-all duration-250 ease-out active:scale-95 ${
            active
              ? "bg-white px-3.5 text-[#18201E] shadow-xs"
              : "w-11 text-white/75 hover:text-white"
          }`}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
          {active && <span className="pg-nav-label whitespace-nowrap">{label}</span>}
        </button>
      </div>
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="pg-safe-nav-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pt-2"
    >
      <div
        className="pointer-events-auto relative grid h-[66px] w-full max-w-[358px] grid-cols-[1fr_1fr_64px_1fr_1fr] items-center rounded-[33px] px-2 backdrop-blur-md transition-colors duration-250"
        style={{
          backgroundColor: "var(--pg-charcoal-glass)",
          border: "1px solid var(--pg-charcoal-rim)",
          boxShadow: "var(--pg-shadow-nav)",
        }}
      >
        {LEFT_TABS.map(renderTab)}

        <div className="relative flex items-center justify-center">
          <button
            type="button"
            onClick={onScan}
            aria-label="Scan QR code"
            className="absolute -top-9 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E] text-white transition-transform duration-150 active:scale-95"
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
    </nav>
  );
}
