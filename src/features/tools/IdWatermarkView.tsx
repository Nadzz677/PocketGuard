import { useEffect, useRef, useState } from "react";
import { Download, Share2, Upload } from "lucide-react";
import { Card, ExplainerBox, ToggleRow, TopBar } from "../../components/ui";
import { saveCleanFileToDevice } from "../../lib/tauri";

interface IdWatermarkViewProps {
  onBack: () => void;
}

type OpacityPreset = "light" | "medium" | "dark";
type ColorPreset = "teal" | "charcoal" | "red";

const PRESETS = [
  { label: "For rental", text: "FOR RENTAL APPLICATION ONLY" },
  { label: "For bank", text: "FOR BANK VERIFICATION ONLY" },
  { label: "For KYC", text: "FOR IDENTITY CHECK ONLY" },
];

const OPACITY_MAP: Record<OpacityPreset, number> = {
  light: 0.22,
  medium: 0.38,
  dark: 0.56,
};

const COLOR_MAP: Record<ColorPreset, { label: string; rgb: string }> = {
  teal: { label: "Teal", rgb: "15, 118, 110" },
  charcoal: { label: "Charcoal", rgb: "24, 32, 30" },
  red: { label: "Red", rgb: "185, 28, 28" },
};

function todayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function IdWatermarkView({ onBack }: IdWatermarkViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string>("id_card.jpg");
  const [watermarkText, setWatermarkText] = useState<string>(PRESETS[0].text);
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [opacity, setOpacity] = useState<OpacityPreset>("medium");
  const [stampColor, setStampColor] = useState<ColorPreset>("teal");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fullStamp = includeDate
    ? `${watermarkText.trim() || "FOR VERIFICATION ONLY"} · ${todayStamp()}`
    : watermarkText.trim() || "FOR VERIFICATION ONLY";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawWatermark = (width: number, height: number) => {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-Math.PI / 6);
      const fontSize = Math.max(18, Math.round(width / 22));
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.fillStyle = `rgba(${COLOR_MAP[stampColor].rgb}, ${OPACITY_MAP[opacity]})`;
      ctx.textAlign = "center";

      const stepY = fontSize * 3.1;
      const stepX = Math.max(260, ctx.measureText(fullStamp).width + 72);
      for (let y = -height; y <= height; y += stepY) {
        for (let x = -width; x <= width; x += stepX) {
          ctx.fillText(fullStamp, x, y);
        }
      }
      ctx.restore();
    };

    if (!imageUrl) {
      canvas.width = 720;
      canvas.height = 440;
      ctx.fillStyle = "#EDF3F0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(28, 28, canvas.width - 56, canvas.height - 56);
      ctx.strokeStyle = "#D4E0DA";
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

      ctx.fillStyle = "#DCE7E2";
      ctx.fillRect(62, 118, 136, 168);
      ctx.fillStyle = "#8DA29A";
      ctx.fillRect(228, 134, 240, 22);
      ctx.fillStyle = "#B7C7C0";
      ctx.fillRect(228, 178, 310, 16);
      ctx.fillRect(228, 212, 260, 16);
      ctx.fillRect(228, 246, 190, 16);

      ctx.fillStyle = "#5B6B64";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("SAMPLE ID PREVIEW", 62, 82);

      drawWatermark(canvas.width, canvas.height);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      drawWatermark(canvas.width, canvas.height);
    };
    img.src = imageUrl;
  }, [imageUrl, fullStamp, opacity, stampColor]);

  const handleSelectPhoto = (file: File) => {
    setStatusMessage(null);
    setSourceName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildOutputName = () => {
    const stem = sourceName.includes(".") ? sourceName.slice(0, sourceName.lastIndexOf(".")) : sourceName;
    return `${stem}_watermarked.jpg`;
  };

  const handleSaveCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const outName = buildOutputName();
    const res = await saveCleanFileToDevice(outName, "image/jpeg", dataUrl);
    setStatusMessage(
      res.ok
        ? `Saved watermarked photo to ${res.location}.`
        : res.error ?? "Could not save watermarked copy."
    );
  };

  const handleShareCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], buildOutputName(), { type: "image/jpeg" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Watermarked ID photo",
          });
          setStatusMessage("Shared watermarked copy.");
          return;
        }
      } catch {
        // Fallback to saving cleanly
      }
    }
    await handleSaveCopy();
  };

  return (
    <div className="pg-safe-bottom-scroll mx-auto w-full max-w-[430px]">
      <TopBar title="ID photo watermark" onBack={onBack} />

      <div className="space-y-3 px-5 pt-2">
        <ExplainerBox text="Sending a photo of your ID can be risky if someone reuses it. Adding light text across it shows who it was meant for and keeps it safe." />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Choose ID photo to watermark"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleSelectPhoto(f);
            e.target.value = "";
          }}
        />

        <Card className="space-y-3">
          <div className="overflow-hidden rounded-2xl border" style={{ borderColor: "var(--pg-border)" }}>
            <canvas ref={canvasRef} className="block h-auto w-full" aria-label="Watermarked photo preview" />
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pg-btn-secondary inline-flex w-full items-center justify-center gap-2"
          >
            <Upload size={16} strokeWidth={1.75} />
            {imageUrl ? "Choose a different photo" : "Choose ID photo from phone"}
          </button>
        </Card>

        <Card className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => {
              const active = watermarkText === preset.text;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setWatermarkText(preset.text)}
                  className="min-h-[40px] rounded-full px-3.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface-muted)",
                    color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pg-watermark-input"
              className="text-xs font-semibold"
              style={{ color: "var(--pg-text-secondary)" }}
            >
              Watermark text
            </label>
            <input
              id="pg-watermark-input"
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="e.g. FOR BANK APPLICATION ONLY"
              className="pg-input-well w-full px-3 py-2.5 text-xs font-medium outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
              Text strength
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["light", "medium", "dark"] as const).map((level) => {
                const active = opacity === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setOpacity(level)}
                    className="min-h-[40px] rounded-full text-xs font-semibold capitalize"
                    style={{
                      backgroundColor: active ? "var(--pg-pill-active-bg)" : "var(--pg-surface-muted)",
                      color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold" style={{ color: "var(--pg-text-secondary)" }}>
              Watermark color
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["teal", "charcoal", "red"] as const).map((colorKey) => {
                const active = stampColor === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setStampColor(colorKey)}
                    className="min-h-[40px] rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: active
                        ? "var(--pg-pill-active-bg)"
                        : "var(--pg-surface-muted)",
                      color: active ? "var(--pg-pill-active-fg)" : "var(--pg-text-secondary)",
                    }}
                  >
                    {COLOR_MAP[colorKey].label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--pg-text-muted)" }}>
            GPS and camera metadata are automatically removed when saving the watermarked copy.
          </p>
        </Card>

        <ToggleRow
          title="Include today's date"
          subtitle="Adds today's date next to the watermark text."
          checked={includeDate}
          onChange={setIncludeDate}
        />

        {statusMessage && (
          <div
            className="rounded-2xl p-3 text-xs font-medium"
            style={{
              backgroundColor: "var(--pg-safe-bg)",
              color: "var(--pg-safe-fg)",
            }}
          >
            {statusMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleSaveCopy()}
            className="pg-btn-primary inline-flex items-center justify-center gap-2"
          >
            <Download size={16} strokeWidth={1.75} />
            Save copy
          </button>
          <button
            type="button"
            onClick={() => void handleShareCopy()}
            className="pg-btn-secondary inline-flex items-center justify-center gap-2"
          >
            <Share2 size={16} strokeWidth={1.75} />
            Share copy
          </button>
        </div>
      </div>
    </div>
  );
}
