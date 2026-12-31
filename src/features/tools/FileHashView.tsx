import { useEffect, useRef, useState } from "react";
import { Check, Copy, FileCheck2, Upload } from "lucide-react";
import { Card, ExplainerBox, TopBar, VerdictPill } from "../../components/ui";
import {
  copyToClipboard,
  fileToBase64,
  readFromClipboard,
  verifyFileHashOffline,
  type HashVerifyResult,
} from "../../lib/tauri";

interface FileHashViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
}

export function FileHashView({ onBack, onHistoryUpdated }: FileHashViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");
  const [fileBase64, setFileBase64] = useState<string>("");
  const [expectedHash, setExpectedHash] = useState<string>("");
  const [result, setResult] = useState<HashVerifyResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileBase64) return;
    let active = true;
    void (async () => {
      try {
        const res = await verifyFileHashOffline(fileName, fileBase64, expectedHash, false);
        if (active) {
          setResult(res);
          setError(null);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      active = false;
    };
  }, [fileBase64, fileName, expectedHash]);

  const handlePickFile = async (file: File) => {
    setError(null);
    try {
      const base64 = await fileToBase64(file);
      setFileName(file.name);
      setFileBase64(base64);
      const res = await verifyFileHashOffline(file.name, base64, expectedHash, Boolean(expectedHash.trim()));
      setResult(res);
      if (res.validExpected) {
        onHistoryUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleVerifyExplicit = async () => {
    if (!fileBase64) {
      setError("Pick a downloaded file first.");
      return;
    }
    try {
      const res = await verifyFileHashOffline(fileName, fileBase64, expectedHash, true);
      setResult(res);
      if (res.validExpected) {
        onHistoryUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text.trim()) {
      setExpectedHash(text.trim());
    }
  };

  const handleCopyComputed = async () => {
    if (!result?.computedSha256) return;
    const ok = await copyToClipboard(result.computedSha256);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="File hash verifier" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Every file has a unique code like a digital fingerprint. If it matches the code on the official download page, the file was not tampered with." />

        <input
          ref={fileInputRef}
          type="file"
          aria-label="Choose a file to verify SHA-256"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handlePickFile(f);
            e.target.value = "";
          }}
        />

        <Card className="space-y-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-dashed p-3.5 text-left transition-transform active:scale-[0.99]"
            style={{
              borderColor: "var(--pg-input-border)",
              backgroundColor: "var(--pg-surface-muted)",
            }}
          >
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: "var(--pg-accent-soft)",
                color: "var(--pg-accent)",
              }}
            >
              {fileName ? <FileCheck2 size={20} strokeWidth={1.75} /> : <Upload size={20} strokeWidth={1.75} />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">
                {fileName || "Choose downloaded file"}
              </div>
              <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                {fileName ? "Tap to choose another file" : "Calculates SHA-256 offline on your phone"}
              </div>
            </div>
          </button>

          {result && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                  Computed SHA-256
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyComputed()}
                  className="inline-flex items-center gap-1 text-xs font-semibold"
                  style={{ color: "var(--pg-accent)" }}
                >
                  {copied ? <Check size={13} strokeWidth={1.75} /> : <Copy size={13} strokeWidth={1.75} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="pg-input-well break-all p-2.5 font-mono text-[11px] leading-relaxed">
                {result.computedSha256}
              </div>
            </div>
          )}
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
              Expected SHA-256
            </span>
            <div className="flex items-center gap-3 text-xs font-semibold">
              {expectedHash && (
                <button
                  type="button"
                  onClick={() => setExpectedHash("")}
                  style={{ color: "var(--pg-text-muted)" }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => void handlePaste()}
                style={{ color: "var(--pg-accent)" }}
              >
                Paste
              </button>
            </div>
          </div>

          <textarea
            rows={3}
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="Paste the 64-character SHA-256 code from the official website..."
            className="pg-input-well w-full resize-none p-3 font-mono text-xs leading-relaxed outline-none"
          />

          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
              {error}
            </p>
          )}
        </Card>

        <button
          type="button"
          onClick={() => void handleVerifyExplicit()}
          className="pg-btn-primary w-full"
        >
          Verify fingerprint
        </button>

        {result && expectedHash.trim().length > 0 && (
          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <VerdictPill status={result.verdict} />
              <span className="text-xs font-semibold">
                {result.validExpected
                  ? result.matches
                    ? "Exact match"
                    : "Mismatch"
                  : "Incomplete hash"}
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
              {result.summary}
            </p>
            {result.validExpected && !result.matches && (
              <div
                className="space-y-1 rounded-xl p-2.5 font-mono text-[11px]"
                style={{ backgroundColor: "var(--pg-surface-muted)" }}
              >
                <div>
                  <span style={{ color: "var(--pg-text-muted)" }}>File starts: </span>
                  <span className="font-bold">{result.computedSha256.slice(0, 12)}...</span>
                </div>
                <div>
                  <span style={{ color: "var(--pg-text-muted)" }}>Expected: </span>
                  <span className="font-bold" style={{ color: "var(--pg-suspicious-fg)" }}>
                    {result.expectedSha256.slice(0, 12)}...
                  </span>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
