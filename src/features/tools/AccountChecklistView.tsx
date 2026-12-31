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

type ChecklistTier = "essential" | "everyday";
type ChecklistFilter = "all" | "essential" | "everyday" | "todo";

const ESSENTIAL_IDS = new Set([
  "email_2fa",
  "unique_bank_pw",
  "chat_pin",
  "sim_lock_pin",
  "recovery_codes",
  "bank_alerts",
]);

const ITEM_GUIDES: Record<string, string> = {
  email_2fa:
    "Open your Google or Outlook account security settings and enable 2-Step Verification using an authenticator app or passkey.",
  unique_bank_pw:
    "Use PocketGuard's Password generator to set a password for your bank that you never use on shopping or social apps.",
  chat_pin:
    "In WhatsApp (Settings > Account > Two-step verification) or Telegram (Privacy and Security), set a 6-digit PIN so nobody can hijack your chat account.",
  sim_lock_pin:
    "Ask your mobile carrier to set a SIM-swap security PIN on your telco account, and enable SIM card lock in Android Security settings.",
  recovery_codes:
    "Download or write down your backup recovery codes for email and banking, then keep them in a safe folder at home offline.",
  bank_alerts:
    "Open your banking app's notification settings and turn on instant push or SMS alerts for every login, transfer, and card spend.",
  google_devices:
    "Check Security > Your devices in your Google account and sign out any old phone, tablet, or browser you no longer recognize.",
  social_privacy:
    "In Instagram, Facebook, and TikTok privacy settings, turn off 'Let others find you by phone number or email' and limit who can message you.",
  email_forwarding:
    "Open Gmail or Outlook on web > Settings > Forwarding and Filters, and verify no unknown address is automatically copying your emails.",
  app_logins:
    "Open Google Account > Security > Your connections to third-party apps and revoke old games or websites you no longer use.",
  cloud_backup:
    "In Android Settings > Google > Backup, confirm automatic backup is on so contacts, photos, and settings survive if your phone breaks or is lost.",
  find_my_device:
    "In Android Settings > Security & privacy > Device finders, make sure Find My Device is enabled so you can lock or erase a lost phone.",
  browser_autofill:
    "Open Chrome > Settings > Payment methods and remove saved debit or credit cards you rarely use online.",
  recovery_contact:
    "Check your Google, Apple, and bank profiles to remove old phone numbers or old work emails that could be reassigned to someone else.",
};

function getItemTier(id: string): ChecklistTier {
  return ESSENTIAL_IDS.has(id) ? "essential" : "everyday";
}

export function AccountChecklistView({ onBack }: AccountChecklistViewProps) {
  const [items, setItems] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST_ITEMS);
  const [filter, setFilter] = useState<ChecklistFilter>("all");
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

  const essentialItems = items.filter((i) => getItemTier(i.id) === "essential");
  const everydayItems = items.filter((i) => getItemTier(i.id) === "everyday");

  const completedCount = items.filter((i) => i.completed).length;
  const essentialDone = essentialItems.filter((i) => i.completed).length;
  const everydayDone = everydayItems.filter((i) => i.completed).length;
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

  const applyFilter = (list: ChecklistItem[]) => {
    if (filter === "todo") return list.filter((i) => !i.completed);
    return list;
  };

  const showEssentials = filter === "all" || filter === "essential" || filter === "todo";
  const showEveryday = filter === "all" || filter === "everyday" || filter === "todo";

  const visibleEssentials = showEssentials ? applyFilter(essentialItems) : [];
  const visibleEveryday = showEveryday ? applyFilter(everydayItems) : [];

  const renderSection = (title: string, subtitle: string, list: ChecklistItem[]) => {
    if (list.length === 0) return null;
    return (
      <section className="space-y-2.5">
        <div className="px-1">
          <h2
            className="text-[11px] font-semibold tracking-wider"
            style={{ color: "var(--pg-text-secondary)" }}
          >
            {title}
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--pg-text-muted)" }}>
            {subtitle}
          </p>
        </div>

        <div className="space-y-2">
          {list.map((item) => {
            const expanded = expandedId === item.id;
            const guide = ITEM_GUIDES[item.id];
            return (
              <Card key={item.id} padding="sm" className="space-y-2">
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
                      className={`text-sm font-semibold leading-snug ${
                        item.completed ? "line-through opacity-60" : ""
                      }`}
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
                      {expanded ? (
                        <ChevronUp size={18} strokeWidth={1.75} />
                      ) : (
                        <ChevronDown size={18} strokeWidth={1.75} />
                      )}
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
      </section>
    );
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Account checklist" onBack={onBack} />

      <div className="space-y-4 px-5 pt-2">
        <ExplainerBox text="Start with the 6 big essentials that stop account takeovers, then knock out the 8 small everyday habits at your own pace. Everything stays saved offline on this phone." />

        <Card className="space-y-3">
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
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <div
              className="rounded-xl px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--pg-surface-muted)" }}
            >
              <div style={{ color: "var(--pg-text-muted)" }}>Big essentials</div>
              <div className="mt-0.5 font-bold">
                {essentialDone}/{essentialItems.length} done
              </div>
            </div>
            <div
              className="rounded-xl px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--pg-surface-muted)" }}
            >
              <div style={{ color: "var(--pg-text-muted)" }}>Everyday habits</div>
              <div className="mt-0.5 font-bold">
                {everydayDone}/{everydayItems.length} done
              </div>
            </div>
          </div>
        </Card>

        <div className="pg-no-scrollbar flex gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Checklist filter">
          {(
            [
              { id: "all", label: "All" },
              { id: "essential", label: "Big essentials" },
              { id: "everyday", label: "Everyday" },
              { id: "todo", label: "To do" },
            ] as const
          ).map((pill) => {
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(pill.id)}
                className="min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors"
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

        {visibleEssentials.length === 0 && visibleEveryday.length === 0 ? (
          <Card className="py-8 text-center">
            <p className="text-sm font-semibold">All done here!</p>
            <p className="mt-1 text-xs" style={{ color: "var(--pg-text-muted)" }}>
              Every checklist item in this view is ticked off.
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {renderSection(
              "BIG ESSENTIALS",
              "High-impact locks that stop most account takeovers.",
              visibleEssentials
            )}
            {renderSection(
              "SMALL EVERYDAY HABITS",
              "Quick 2-minute checkups that close hidden privacy gaps.",
              visibleEveryday
            )}
          </div>
        )}
      </div>
    </div>
  );
}
