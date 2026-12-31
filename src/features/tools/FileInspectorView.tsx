import { useRef, useState } from "react";
import {
  Check,
  Copy,
  FileSearch,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Upload,
} from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar, VerdictPill } from "../../components/ui";
import {
  cleanPhotoMetaOffline,
  copyToClipboard,
  fileToBase64,
  inspectFileOffline,
  inspectPhotoMetaOffline,
  saveCleanFileToDevice,
  type FileInspectionResult,
  type PhotoMetadataReport,
} from "../../lib/tauri";

interface FileInspectorViewProps {
  onBack: () => void;
  onHistoryUpdated: () => void;
}

type InspectorTab = "metadata" | "permissions" | "hash";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function makeRandomName(originalName: string): string {
  const ext = originalName.includes(".") ? originalName.split(".").pop()!.toLowerCase() : "jpg";
  const rand = Math.floor(0x100000 + Math.random() * 0xef0000).toString(16);
  return `photo_${rand}.${ext}`;
}

export function FileInspectorView({ onBack, onHistoryUpdated }: FileInspectorViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedBase64, setSelectedBase64] = useState<string | null>(null);
  const [inspection, setInspection] = useState<FileInspectionResult | null>(null);
  const [photoMeta, setPhotoMeta] = useState<PhotoMetadataReport | null>(null);
  const [activeTab, setActiveTab] = useState<InspectorTab>("metadata");
  const [customOutputName, setCustomOutputName] = useState<string>("");
  const [filenameRandomized, setFilenameRandomized] = useState(false);
  const [randomizeGps, setRandomizeGps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectFile = async (file: File) => {
    setError(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      const base64 = await fileToBase64(file);
      setSelectedBase64(base64);
      const fileResult = await inspectFileOffline(file.name, base64, true);
      setInspection(fileResult);
      onHistoryUpdated();

      const stem = file.name.includes(".") ? file.name.slice(0, file.name.lastIndexOf(".")) : file.name;
      const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "jpg";
      setCustomOutputName(`${stem}_clean.${ext}`);
      setFilenameRandomized(false);

      if (fileResult.isPhoto) {
        try {
          const meta = await inspectPhotoMetaOffline(file.name, base64);
          setPhotoMeta(meta);
        } catch {
          setPhotoMeta(null);
        }
        setActiveTab("metadata");
      } else if (fileResult.isApk) {
        setPhotoMeta(null);
        setActiveTab("permissions");
      } else {
        setPhotoMeta(null);
        setActiveTab("hash");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRandomizeFilename = () => {
    if (!inspection) return;
    setCustomOutputName(makeRandomName(inspection.fileName));
    setFilenameRandomized(true);
  };

  const handleStripAndSave = async () => {
    if (!inspection || !selectedBase64) return;
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const cleaned = await cleanPhotoMetaOffline(inspection.fileName, selectedBase64, {
        randomizeFilename: filenameRandomized,
        randomizeGps,
        preferredFileName: customOutputName.trim() || undefined,
        saveToHistory: true,
      });
      const finalName = cleaned.suggestedFileName;
      setCustomOutputName(finalName);
      const saved = await saveCleanFileToDevice(finalName, cleaned.mimeType, cleaned.cleanedBase64);
      onHistoryUpdated();

      if (saved.ok) {
        setStatusMessage(`Saved clean copy to ${saved.location}. ${cleaned.summary}`);
      } else {
        setError(saved.error ?? "Could not save cleaned photo.");
      }

      // Re-inspect cleaned bytes so the UI immediately reflects zero risky personal metadata
      const cleanedDataUrl = `data:${cleaned.mimeType};base64,${cleaned.cleanedBase64}`;
      setSelectedBase64(cleanedDataUrl);
      try {
        const updatedMeta = await inspectPhotoMetaOffline(finalName, cleanedDataUrl);
        setPhotoMeta(updatedMeta);
      } catch {
        // Keep current report if format doesn't re-parse
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyHash = async () => {
    if (!inspection?.sha256) return;
    const ok = await copyToClipboard(inspection.sha256);
    if (ok) {
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    }
  };

  const overallVerdict = photoMeta?.hasGps
    ? "suspicious"
    : inspection?.verdict ?? photoMeta?.verdict ?? "safe";

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="File, APK & photo" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Check any photo, PDF, or APK safely on your phone. PocketGuard checks real file headers, APK permissions, SHA-256 fingerprints, and hidden GPS photo tags without running the file." />

        <input
          ref={fileInputRef}
          type="file"
          aria-label="Pick a file or photo to inspect"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleSelectFile(file);
            }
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
              <Upload size={20} strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {inspection ? "Choose another file or photo" : "Choose a photo, APK, or PDF"}
              </div>
              <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                Inspected locally without opening or extracting
              </div>
            </div>
          </button>

          {!inspection && (
            <div className="flex flex-wrap gap-1.5">
              {["JPG / PNG / WebP", "Android APK", "PDF", "ZIP"].map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--pg-surface-muted)",
                    color: "var(--pg-text-muted)",
                  }}
                >
                  {fmt}
                </span>
              ))}
            </div>
          )}

          {busy && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-accent)" }}>
              Checking file offline...
            </p>
          )}
          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--pg-suspicious-fg)" }}>
              {error}
            </p>
          )}
        </Card>

        {inspection && (
          <>
            <Card className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{inspection.fileName}</div>
                  <div className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                    {inspection.detectedType} · {formatBytes(inspection.fileSize)}
                  </div>
                </div>
                <VerdictPill status={overallVerdict} />
              </div>

              <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-secondary)" }}>
                {photoMeta?.hasGps ? photoMeta.summary : inspection.summary}
              </p>

              <div className="grid grid-cols-3 gap-2">
                <div
                  className="rounded-xl p-2.5 text-center"
                  style={{ backgroundColor: "var(--pg-surface-muted)" }}
                >
                  <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                    Real file type
                  </div>
                  <div className="mt-0.5 text-xs font-bold">
                    {inspection.typeMatchesExtension ? "Matches" : "Mismatch"}
                  </div>
                </div>
                <div
                  className="rounded-xl p-2.5 text-center"
                  style={{ backgroundColor: "var(--pg-surface-muted)" }}
                >
                  <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                    Risky tags
                  </div>
                  <div className="mt-0.5 text-xs font-bold">
                    {photoMeta ? photoMeta.risky.length : inspection.warnings.length}
                  </div>
                </div>
                <div
                  className="rounded-xl p-2.5 text-center"
                  style={{ backgroundColor: "var(--pg-surface-muted)" }}
                >
                  <div className="text-[11px]" style={{ color: "var(--pg-text-muted)" }}>
                    App perms
                  </div>
                  <div className="mt-0.5 text-xs font-bold">
                    {inspection.isApk ? inspection.permissions.length : "None"}
                  </div>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "metadata", label: "Metadata" },
                  { id: "permissions", label: "Permissions" },
                  { id: "hash", label: "SHA-256" },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className="min-h-[42px] rounded-full text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface)",
                      color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                      border: active ? "none" : "1px solid var(--pg-border)",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "metadata" && (
              <div className="space-y-3">
                {photoMeta ? (
                  <>
                    <Card className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ShieldAlert
                            size={16}
                            strokeWidth={1.75}
                            style={{
                              color:
                                photoMeta.risky.length > 0
                                  ? "var(--pg-suspicious-fg)"
                                  : "var(--pg-safe-fg)",
                            }}
                          />
                          <span className="text-xs font-bold uppercase tracking-wide">
                            Risky metadata ({photoMeta.risky.length})
                          </span>
                        </div>
                      </div>

                      {photoMeta.risky.length === 0 ? (
                        <p className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                          No GPS location, camera model, or timestamp metadata found.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {photoMeta.risky.map((field) => (
                            <div
                              key={field.key}
                              className="rounded-xl p-2.5"
                              style={{ backgroundColor: "var(--pg-surface-muted)" }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold">{field.label}</span>
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                                  style={{
                                    backgroundColor:
                                      field.key === "gps"
                                        ? "var(--pg-suspicious-bg)"
                                        : "var(--pg-careful-bg)",
                                    color:
                                      field.key === "gps"
                                        ? "var(--pg-suspicious-fg)"
                                        : "var(--pg-careful-fg)",
                                  }}
                                >
                                  Risky
                                </span>
                              </div>
                              <div className="mt-1 text-xs font-medium">{field.value}</div>
                              <div
                                className="mt-0.5 text-[11px]"
                                style={{ color: "var(--pg-text-muted)" }}
                              >
                                {field.detail}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <Card className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={16} strokeWidth={1.75} style={{ color: "var(--pg-safe-fg)" }} />
                        <span className="text-xs font-bold uppercase tracking-wide">
                          Safe metadata ({photoMeta.safe.length})
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {photoMeta.safe.map((field) => (
                          <div
                            key={field.key}
                            className="flex items-center justify-between text-xs"
                          >
                            <span style={{ color: "var(--pg-text-muted)" }}>{field.label}</span>
                            <span className="font-semibold">{field.value}</span>
                          </div>
                        ))}
                      </div>
                    </Card>

                    <Card className="space-y-3">
                      <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--pg-text-muted)" }}>
                        Clean copy options
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold">Output filename</div>
                          <div
                            className="truncate font-mono text-xs"
                            style={{ color: "var(--pg-text-muted)" }}
                          >
                            {customOutputName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRandomizeFilename}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-transform active:scale-95"
                          style={{
                            borderColor: "var(--pg-border)",
                            color: "var(--pg-accent)",
                          }}
                        >
                          <Shuffle size={14} strokeWidth={1.75} />
                          Randomize
                        </button>
                      </div>

                      <ToggleRow
                        title="Randomize GPS location"
                        subtitle="Replace real coordinates with a coarse random ocean location."
                        checked={randomizeGps}
                        onChange={setRandomizeGps}
                      />

                      {statusMessage && (
                        <div
                          className="rounded-xl p-2.5 text-xs font-medium"
                          style={{
                            backgroundColor: "var(--pg-safe-bg)",
                            color: "var(--pg-safe-fg)",
                          }}
                        >
                          {statusMessage}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStripAndSave()}
                        className="pg-btn-primary w-full"
                      >
                        Strip risky metadata & save
                      </button>
                    </Card>
                  </>
                ) : (
                  <Card className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--pg-accent-soft)",
                        color: "var(--pg-accent)",
                      }}
                    >
                      <ImageIcon size={20} strokeWidth={1.75} />
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                      Photo EXIF metadata applies to JPEG, PNG, and WebP images. Switch to Permissions or SHA-256 to inspect this {inspection.detectedType.toLowerCase()}.
                    </p>
                  </Card>
                )}
              </div>
            )}

            {activeTab === "permissions" && (
              <Card className="space-y-2.5">
                {inspection.isApk ? (
                  inspection.permissions.length > 0 ? (
                    <div className="space-y-2">
                      {inspection.permissions.map((perm) => (
                        <div
                          key={perm.name}
                          className="rounded-xl p-2.5"
                          style={{ backgroundColor: "var(--pg-surface-muted)" }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-xs font-semibold">
                              {perm.shortName}
                            </span>
                            <VerdictPill
                              status={
                                perm.risk === "high"
                                  ? "suspicious"
                                  : perm.risk === "medium"
                                    ? "careful"
                                    : "safe"
                              }
                            />
                          </div>
                          <p
                            className="mt-1 text-xs leading-relaxed"
                            style={{ color: "var(--pg-text-muted)" }}
                          >
                            {perm.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs" style={{ color: "var(--pg-text-muted)" }}>
                      No Android permissions found inside this APK manifest.
                    </p>
                  )
                ) : (
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--pg-accent-soft)",
                        color: "var(--pg-accent)",
                      }}
                    >
                      <FileSearch size={20} strokeWidth={1.75} />
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
                      Permission scanning applies to Android APK installer files. Select any .apk file to review its requested permissions before installing.
                    </p>
                  </div>
                )}
              </Card>
            )}

            {activeTab === "hash" && (
              <Card className="space-y-3">
                <div className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
                  SHA-256 fingerprint
                </div>
                <div className="pg-input-well break-all p-3 font-mono text-xs leading-relaxed">
                  {inspection.sha256}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyHash()}
                  className="pg-btn-secondary inline-flex w-full items-center justify-center gap-2"
                >
                  {copiedHash ? (
                    <>
                      <Check size={16} strokeWidth={1.75} />
                      SHA-256 copied
                    </>
                  ) : (
                    <>
                      <Copy size={16} strokeWidth={1.75} />
                      Copy SHA-256
                    </>
                  )}
                </button>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
