import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import {
  DEFAULT_CHECKLIST_ITEMS,
  loadChecklist,
  saveChecklistItem,
  type ChecklistItem,
} from "../../lib/tauri";

interface AccountChecklistViewProps {
  onBack: () => void;
}

const ITEM_GUIDES: Record<string, string> = {
  email_2fa:
    "Open your Google or Outlook account security settings and enable 2-Step Verification using an authenticator app or passkey.",
  unique_bank_pw:
    "Use PocketGuard's Password generator to set a password for your bank that you never use on shopping or social apps.",
  chat_pin:
    "In WhatsApp (Settings > Account > Two-step verification) or Telegram (Privacy and Security), set a 6-digit PIN so nobody can hijack your chat account.",
  google_devices:
    "Check Security > Your devices in your Google account and sign out any old phone, tablet, or browser you no longer recognize.",
  recovery_codes:
    "Download or write down your backup recovery codes for email and banking, then keep them in a safe folder at home offline.",
};

export function AccountChecklistView({ onBack }: AccountChecklistViewProps) {
  const [items, setItems] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST_ITEMS);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadChecklist().then((loaded) => {
      if (active && loaded.length > 0) {
        setItems(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const completedCount = items.filter((item) => item.completed).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const handleToggle = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextCompleted = !item.completed;
        void saveChecklistItem(id, nextCompleted);
        return { ...item, completed: nextCompleted };
      })
    );
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Account checklist" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Five small habits that stop most account takeovers. Tick each one off as you go. Your progress stays private on this phone." />

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">
              {completedCount} of {items.length} completed
            </span>
            <span className="text-xs font-bold" style={{ color: "var(--pg-accent)" }}>
              {pct}%
            </span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--pg-surface-muted)" }}
          >
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </Card>

        <div className="space-y-2.5">
          {items.map((item) => {
            const expanded = expandedId === item.id;
            const guide = ITEM_GUIDES[item.id];
            return (
              <Card key={item.id} className="space-y-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.completed}
                    aria-label={item.title}
                    onClick={() => handleToggle(item.id)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors"
                    style={{
                      backgroundColor: item.completed ? "#0F766E" : "transparent",
                      borderColor: item.completed ? "#0F766E" : "var(--pg-input-border)",
                      color: "#FFFFFF",
                    }}
                  >
                    {item.completed && <Check size={16} strokeWidth={2.5} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div
                      className={`text-sm font-semibold ${item.completed ? "line-through opacity-65" : ""}`}
                    >
                      {item.title}
                    </div>
                    <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                      {item.subtitle}
                    </div>
                  </button>

                  {guide && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                      aria-label={`How to complete ${item.title}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{ color: "var(--pg-text-muted)" }}
                    >
                      {expanded ? <ChevronUp size={18} strokeWidth={1.75} /> : <ChevronDown size={18} strokeWidth={1.75} />}
                    </button>
                  )}
                </div>

                {expanded && guide && (
                  <div
                    className="rounded-xl p-3 text-xs leading-relaxed"
                    style={{
                      backgroundColor: "var(--pg-surface-muted)",
                      color: "var(--pg-text-secondary)",
                    }}
                  >
                    {guide}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
