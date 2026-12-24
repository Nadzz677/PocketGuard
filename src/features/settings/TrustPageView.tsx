import { Card, ExplainerBox, TopBar } from "../../components/ui";
import type { TrustPageId } from "../../types/navigation";

interface TrustPageViewProps {
  pageId: TrustPageId;
  onBack: () => void;
}

const TRUST_CONTENT: Record<
  TrustPageId,
  { title: string; explainer: string; items: Array<{ heading: string; body: string }> }
> = {
  "privacy-policy": {
    title: "Privacy policy",
    explainer:
      "PocketGuard is built so you do not have to trust our servers, because there are none. Your links, photos, and passwords stay right on your phone.",
    items: [
      {
        heading: "By default: Nothing leaves your phone",
        body: "No ads, no analytics, no telemetry, and no cloud accounts. Check history and checklist progress live only in local SQLite storage on this device.",
      },
      {
        heading: "Only if you opt into online checks",
        body: "URL lookup checks the domain only. File hash lookup sends the SHA-256 fingerprint only, never the file. Password breach check sends only the first 5 characters of a scrambled hash.",
      },
    ],
  },
  "what-we-do": {
    title: "What we do & don't",
    explainer:
      "PocketGuard is a quiet helper that helps you pause and check before you tap. Here is an honest list of what it covers and what it does not.",
    items: [
      {
        heading: "What PocketGuard does",
        body: "Previews links and QR codes safely without opening them, inspects files and photo metadata on-device, generates strong local passwords, redacts private numbers, and guides calm scam recovery.",
      },
      {
        heading: "What PocketGuard does not do",
        body: "Does not track you, show ads, store data on any server, upload raw files or photos, replace OS security updates, or guarantee 100% scam detection.",
      },
    ],
  },
  "how-checks-work": {
    title: "How checks work",
    explainer:
      "Every built-in check runs using local math and rules stored inside the app, so it works even in Airplane mode.",
    items: [
      {
        heading: "Password generator (100% local)",
        body: "Uses your phone's built-in secure randomness (CSPRNG). Passwords are never saved, logged, or sent anywhere.",
      },
      {
        heading: "Links, files, and metadata",
        body: "Tracking tags, lookalike characters, SHA-256 fingerprints, APK permissions, and EXIF tags are inspected strictly in local memory.",
      },
    ],
  },
  terms: {
    title: "Terms & conditions",
    explainer:
      "Plain-English terms with no sneaky legal traps. By using PocketGuard, you agree to the simple points below.",
    items: [
      {
        heading: "1. Free personal tool",
        body: "PocketGuard is free, ad-free, and does not require an account to use.",
      },
      {
        heading: "2. Helper tool, not a guarantee",
        body: "Automated checks can miss brand-new scams or show occasional false warnings. Always double-check urgent messages with your bank or official source.",
      },
      {
        heading: "3. Your device, your data",
        body: "History and checklist progress live only on your phone. Clearing app data or uninstalling removes them permanently.",
      },
    ],
  },
};

export function TrustPageView({ pageId, onBack }: TrustPageViewProps) {
  const content = TRUST_CONTENT[pageId];
  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title={content.title} onBack={onBack} />
      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text={content.explainer} />
        {content.items.map((item) => (
          <Card key={item.heading} className="space-y-1.5">
            <h2 className="text-sm font-semibold">{item.heading}</h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
              {item.body}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
