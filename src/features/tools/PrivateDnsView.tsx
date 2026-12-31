import { useState } from "react";
import { Check, Copy, ExternalLink, GlobeLock, ShieldCheck } from "lucide-react";
import { Card, ExplainerBox, TopBar } from "../../components/ui";
import {
  copyToClipboard,
  getDeviceCheckupNative,
  openAndroidSettingsNative,
} from "../../lib/tauri";

interface PrivateDnsViewProps {
  onBack: () => void;
}

const DNS_PROVIDERS = [
  {
    id: "quad9",
    name: "Quad9 Security",
    hostname: "dns.quad9.net",
    badge: "Recommended",
    detail: "Non-profit DNS that blocks known phishing, malware, and scam websites with zero personal logging.",
  },
  {
    id: "cloudflare",
    name: "Cloudflare Malware Block",
    hostname: "security.cloudflare-dns.com",
    badge: "Fast",
    detail: "Fast global DNS that blocks known malware and phishing domains automatically.",
  },
  {
    id: "adguard",
    name: "AdGuard DNS",
    hostname: "dns.adguard-dns.com",
    badge: "Ad + scam block",
    detail: "Blocks trackers, intrusive ads, and known scam domains across apps and browsers.",
  },
];

const SETUP_STEPS = [
  "Copy one of the Private DNS hostnames above.",
  "Tap Open Android network settings below.",
  "Look for Private DNS (under More connections or Network & internet).",
  "Choose Private DNS provider hostname, paste it in, and tap Save.",
];

export function PrivateDnsView({ onBack }: PrivateDnsViewProps) {
  const [copiedHost, setCopiedHost] = useState<string | null>(null);
  const checkup = getDeviceCheckupNative();
  const dnsActive = checkup.network.privateDnsActive;
  const dnsHost = checkup.network.privateDnsHost;

  const handleCopy = async (hostname: string) => {
    const ok = await copyToClipboard(hostname);
    if (ok) {
      setCopiedHost(hostname);
      setTimeout(() => setCopiedHost(null), 1800);
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="Private DNS guide" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="DNS is your phone's address book for the web. Switching to a safe Private DNS blocks known scam and phishing domains automatically across every app." />

        <Card className="flex items-center gap-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: dnsActive ? "var(--pg-safe-bg)" : "var(--pg-careful-bg)",
              color: dnsActive ? "var(--pg-safe-fg)" : "var(--pg-careful-fg)",
            }}
          >
            {dnsActive ? (
              <ShieldCheck size={22} strokeWidth={1.75} />
            ) : (
              <GlobeLock size={22} strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">
              {dnsActive ? "Private DNS is active" : "Private DNS is off or automatic"}
            </div>
            <div className="truncate text-xs" style={{ color: "var(--pg-text-muted)" }}>
              {dnsActive
                ? dnsHost || "Protected by Android Private DNS"
                : "Pick a trusted provider below to turn on scam blocking."}
            </div>
          </div>
        </Card>

        <div className="space-y-2.5">
          {DNS_PROVIDERS.map((provider) => {
            const isCopied = copiedHost === provider.hostname;
            return (
              <Card key={provider.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{provider.name}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--pg-safe-bg)",
                      color: "var(--pg-safe-fg)",
                    }}
                  >
                    {provider.badge}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                  {provider.detail}
                </p>
                <div className="pg-input-well flex items-center justify-between gap-2 px-3 py-2">
                  <span className="truncate font-mono text-xs font-semibold">
                    {provider.hostname}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(provider.hostname)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-transform active:scale-95"
                    style={{ color: "var(--pg-accent)" }}
                  >
                    {isCopied ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.75} />}
                    {isCopied ? "Copied" : "Copy"}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--pg-text-muted)" }}>
            How to turn it on (Android)
          </div>
          <ol className="space-y-2">
            {SETUP_STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 text-xs leading-relaxed">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--pg-accent-soft)",
                    color: "var(--pg-accent)",
                  }}
                >
                  {index + 1}
                </span>
                <span style={{ color: "var(--pg-text-secondary)" }}>{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        <button
          type="button"
          onClick={() => openAndroidSettingsNative("wireless")}
          className="pg-btn-primary inline-flex w-full items-center justify-center gap-2"
        >
          Open Android network settings
          <ExternalLink size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
