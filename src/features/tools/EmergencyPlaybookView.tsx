import { useState } from "react";
import { Check, ClipboardX, KeyRound } from "lucide-react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import { clearClipboard } from "../../lib/tauri";
import type { ToolId } from "../../types/navigation";

interface EmergencyPlaybookViewProps {
  onBack: () => void;
  onOpenTool: (toolId: ToolId) => void;
}

interface PlaybookScenario {
  id: string;
  label: string;
  headline: string;
  steps: Array<{ title: string; detail: string }>;
}

const SCENARIOS: PlaybookScenario[] = [
  {
    id: "tapped-link",
    label: "Tapped link",
    headline: "If you opened a suspicious link in SMS, WhatsApp, or email:",
    steps: [
      { title: "Close the browser tab right away", detail: "Do not type any passwords, bank logins, or card details on that page." },
      { title: "Check Downloads for sneaky files", detail: "Delete any APK or ZIP file that downloaded automatically without opening it." },
      { title: "Turn on Airplane mode briefly if it looks active", detail: "Pause internet access while you inspect anything unfamiliar." },
      { title: "Change passwords if you typed anything", detail: "Start with email and banking apps using a different trusted device." },
      { title: "Warn contacts if a chat account was involved", detail: "Let family or friends know if the scam tried to log into your messaging app." },
    ],
  },
  {
    id: "installed-apk",
    label: "Installed APK",
    headline: "If you installed an unknown app outside Google Play:",
    steps: [
      { title: "Turn on Airplane mode immediately", detail: "Stop the app from sending your SMS OTPs or contacting remote servers." },
      { title: "Remove Accessibility or Device Admin access", detail: "Open Android Settings > Accessibility and Security > Device admin apps, and revoke any unknown app." },
      { title: "Uninstall the suspicious app", detail: "If Android blocks uninstalling, reboot into Safe Mode and remove it there." },
      { title: "Call your bank from another phone", detail: "Use the official number on the back of your card to freeze transfers if needed." },
      { title: "Change banking and email passwords", detail: "Use a clean device and check active sessions in your Google account." },
    ],
  },
  {
    id: "shared-otp",
    label: "Shared OTP",
    headline: "If you read out or typed a one-time code (OTP / TAC):",
    steps: [
      { title: "Call your bank's fraud hotline now", detail: "Use the phone number printed on the back of your card, never a number from the message." },
      { title: "Ask to freeze outgoing transfers and cards", detail: "Even a 1-minute delay matters. Request a temporary kill switch on online banking." },
      { title: "Change your banking and email passwords", detail: "Create a brand-new unique password that is not used anywhere else." },
      { title: "Check linked devices in banking and chat apps", detail: "Sign out any unknown phone or web session immediately." },
      { title: "Save screenshots for a police and bank report", detail: "Keep the caller number, chat history, and transaction timestamps." },
    ],
  },
  {
    id: "shared-password",
    label: "Shared password",
    headline: "If you entered your password on a fake site or gave it away:",
    steps: [
      { title: "Change the password right now", detail: "Use Password generator to make a completely new random password." },
      { title: "Update every other site using that same password", detail: "Scammers test leaked passwords on email, banking, and shopping apps." },
      { title: "Sign out all active sessions", detail: "Use 'Sign out of all devices' in Account Security settings." },
      { title: "Turn on 2-step login (2FA)", detail: "Add an authenticator app or passkey so a password alone is not enough." },
      { title: "Check email forwarding rules", detail: "Make sure no hidden forwarding address or filter was added to your inbox." },
    ],
  },
  {
    id: "info-leaked",
    label: "Info leaked",
    headline: "If your IC number, address, or personal ID photo was shared:",
    steps: [
      { title: "Stay alert for follow-up impersonation calls", detail: "Scammers often call back pretending to be police, tax officers, or bank staff using your leaked details." },
      { title: "Turn on transaction alerts with your bank", detail: "Enable instant app notifications and SMS alerts for any card or transfer activity." },
      { title: "Lock down your mobile carrier SIM", detail: "Ask your telco to add a SIM-swap PIN so nobody can clone your phone number." },
      { title: "Check your credit report for unfamiliar loans", detail: "Watch for new credit cards or accounts opened in your name over the next few months." },
      { title: "File a brief police report if an ID copy was stolen", detail: "Having an official timestamped report protects you if someone misuses your ID later." },
    ],
  },
  {
    id: "privacy-leaked",
    label: "Privacy leaked",
    headline: "If private photos, chats, or location details were exposed or threatened:",
    steps: [
      { title: "Stop replying and never pay blackmail", detail: "Paying scammers almost always leads to more demands. Cut contact immediately." },
      { title: "Capture calm evidence before blocking", detail: "Save usernames, profile links, and threatening messages for reporting." },
      { title: "Set social accounts to Private", detail: "Hide your friends list, tagged photos, and phone number lookup settings." },
      { title: "Report the account and request takedown", detail: "Use the platform's intimate-image or harassment report tool (such as StopNCII.org for private images)." },
      { title: "Tell a trusted friend or family member", detail: "You do not have to handle threats alone. Support makes scammers lose leverage." },
    ],
  },
  {
    id: "bank-scam-call",
    label: "Bank scam call",
    headline: "If someone called claiming to be your bank, police, or courier:",
    steps: [
      { title: "Hang up immediately", detail: "Real banks and police will never pressure you to stay on the line or transfer funds to a 'safe account'." },
      { title: "Do not call back the number they gave you", detail: "Caller ID can be spoofed. Look up the official hotline on the back of your card." },
      { title: "Verify your account inside your real banking app", detail: "Open your official app directly instead of tapping any link sent during the call." },
      { title: "Report the scam number to your national hotline", detail: "Share the phone number and any mule bank account number they sent." },
      { title: "Clear copied account numbers or codes", detail: "Tap Clear clipboard below if you copied anything during the call." },
    ],
  },
  {
    id: "lost-phone",
    label: "Lost phone",
    headline: "If your phone was lost or stolen:",
    steps: [
      { title: "Lock and locate via Find My Device", detail: "Sign in at android.com/find from another phone or computer to lock the screen with a message." },
      { title: "Call your telco to suspend your SIM card", detail: "Stops anyone from moving your SIM into another phone to receive SMS OTP codes." },
      { title: "Notify your banks to pause mobile banking tokens", detail: "Ask them to deactivate the digital token registered on the lost phone." },
      { title: "Change your Google and email passwords", detail: "Revoke access for the lost device under Google Security > Your devices." },
      { title: "Remote erase if recovery looks unlikely", detail: "Trigger remote wipe via Find My Device to protect photos, chats, and saved logins." },
    ],
  },
];

export function EmergencyPlaybookView({ onBack, onOpenTool }: EmergencyPlaybookViewProps) {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [clipboardCleared, setClipboardCleared] = useState(false);

  const activeScenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0];

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClearClipboard = async () => {
    const ok = await clearClipboard();
    if (ok) {
      setClipboardCleared(true);
      setTimeout(() => setClipboardCleared(false), 2200);
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Emergency playbook" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Pick what happened below and follow the steps in order. Stay calm, move fast, and lock down your main accounts first." />

        <div
          className="pg-no-scrollbar flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Emergency scenarios"
        >
          {SCENARIOS.map((scenario) => {
            const active = scenario.id === activeScenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(scenario.id)}
                className="min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                  color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  border: active ? "none" : "1px solid var(--pg-border)",
                }}
              >
                {scenario.label}
              </button>
            );
          })}
        </div>

        <Card padding="sm">
          <p className="text-xs font-semibold leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
            {activeScenario.headline}
          </p>
        </Card>

        <div className="space-y-2.5">
          {activeScenario.steps.map((step, index) => {
            const stepKey = `${activeScenario.id}:${index}`;
            const done = Boolean(checkedSteps[stepKey]);
            return (
              <Card key={stepKey} padding="sm">
                <button
                  type="button"
                  onClick={() => toggleStep(stepKey)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: done ? "var(--pg-safe-bg)" : "var(--pg-suspicious-bg)",
                      color: done ? "var(--pg-safe-fg)" : "var(--pg-suspicious-fg)",
                    }}
                  >
                    {done ? <Check size={14} strokeWidth={2.5} /> : index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-semibold ${done ? "line-through opacity-60" : ""}`}>
                      {step.title}
                    </div>
                    <p
                      className="mt-0.5 text-xs leading-relaxed"
                      style={{ color: "var(--pg-text-muted)" }}
                    >
                      {step.detail}
                    </p>
                  </div>
                </button>
              </Card>
            );
          })}
        </div>

        {clipboardCleared && (
          <div
            className="rounded-2xl p-3 text-xs font-medium"
            style={{ backgroundColor: "var(--pg-safe-bg)", color: "var(--pg-safe-fg)" }}
          >
            Clipboard cleared cleanly.
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => onOpenTool("password-generator")}
            className="pg-btn-primary inline-flex w-full items-center justify-center gap-2"
          >
            <KeyRound size={16} strokeWidth={1.75} />
            Create a fresh password
          </button>

          <button
            type="button"
            onClick={() => void handleClearClipboard()}
            className="pg-btn-secondary inline-flex w-full items-center justify-center gap-2"
          >
            <ClipboardX size={16} strokeWidth={1.75} />
            Clear clipboard now
          </button>
        </div>
      </div>
    </div>
  );
}
