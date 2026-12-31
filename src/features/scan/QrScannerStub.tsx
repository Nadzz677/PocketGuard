import {
  cancel,
  checkPermissions,
  Format,
  requestPermissions,
  scan,
} from "@tauri-apps/plugin-barcode-scanner";
import { Flashlight, Image, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isTauriRuntime, setTorchNative } from "../../lib/tauri";

interface QrScannerStubProps {
  onClose: () => void;
  onScannedValue: (rawValue: string) => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export function QrScannerStub({ onClose, onScannedValue }: QrScannerStubProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [statusText, setStatusText] = useState("Point camera at any QR code");
  const [manualInput, setManualInput] = useState("");
  const [isNativeMobile, setIsNativeMobile] = useState(false);

  useEffect(() => {
    let active = true;
    const isAndroid =
      isTauriRuntime() &&
      typeof navigator !== "undefined" &&
      /android|iphone|ipad/i.test(navigator.userAgent);

    if (!isAndroid) {
      setStatusText("Camera scanner runs on Android devices. Paste a QR link below to test.");
      return;
    }

    setIsNativeMobile(true);
    document.documentElement.classList.add("pg-scanner-active");

    void (async () => {
      try {
        let perm = await checkPermissions();
        if (perm !== "granted") {
          perm = await requestPermissions();
        }
        if (!active) return;
        if (perm !== "granted") {
          setStatusText("Camera permission is needed to scan live. You can also choose a QR photo below.");
          return;
        }
        const scanned = await scan({
          windowed: true,
          formats: [Format.QRCode],
        });
        if (!active) return;
        if (scanned?.content) {
          onScannedValue(scanned.content);
        }
      } catch {
        if (active) {
          setStatusText("Camera scanner closed or unavailable.");
        }
      }
    })();

    return () => {
      active = false;
      document.documentElement.classList.remove("pg-scanner-active");
      setTorchNative(false);
      void cancel().catch(() => {});
    };
  }, [onScannedValue]);

  const handleToggleTorch = () => {
    const next = !torchOn;
    const changed = setTorchNative(next);
    if (changed || !isNativeMobile) {
      setTorchOn(next);
    } else {
      setStatusText("Flashlight could not be switched while the camera is locked.");
    }
  };

  const handlePickQrPhoto = async (file: File) => {
    if (typeof window === "undefined" || !window.BarcodeDetector) {
      setStatusText("QR photo decoding is not supported on this browser view. Point the camera at the QR code instead.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      const first = codes.find((c) => c.rawValue && c.rawValue.trim())?.rawValue;
      if (first) {
        onScannedValue(first.trim());
      } else {
        setStatusText("No QR code found in that photo. Try a clearer crop.");
      }
    } catch {
      setStatusText("Could not read a QR code from that photo.");
    }
  };

  return (
    <div
      className={`pg-safe-top pg-page-enter fixed inset-0 z-40 flex flex-col justify-between px-5 pb-12 text-white ${
        isNativeMobile ? "bg-black/35" : "bg-[#121C1B]"
      }`}
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        aria-label="Choose QR photo"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handlePickQrPhoto(f);
          e.target.value = "";
        }}
      />

      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md transition-transform active:scale-95"
        >
          <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <h1 className="text-base font-semibold">Scan QR</h1>

        <button
          type="button"
          onClick={handleToggleTorch}
          aria-label="Toggle torch"
          aria-pressed={torchOn}
          className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-transform active:scale-95 ${
            torchOn ? "border-[#2DD4BF] bg-[#0F766E]/60" : "border-white/25 bg-white/15"
          }`}
        >
          <Flashlight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>

      <div className="mx-auto flex flex-col items-center gap-4">
        <div className="relative flex h-60 w-60 items-center justify-center rounded-[26px] border border-white/20 bg-transparent">
          <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-[26px] border-l-[3.5px] border-t-[3.5px] border-[#2DD4BF]" />
          <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-[26px] border-r-[3.5px] border-t-[3.5px] border-[#2DD4BF]" />
          <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-[26px] border-b-[3.5px] border-l-[3.5px] border-[#2DD4BF]" />
          <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-[26px] border-b-[3.5px] border-r-[3.5px] border-[#2DD4BF]" />
        </div>

        <p className="max-w-[270px] text-center text-xs text-white/85">{statusText}</p>

        {!isNativeMobile && (
          <form
            className="flex w-full max-w-[310px] gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (manualInput.trim()) onScannedValue(manualInput.trim());
            }}
          >
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Simulate QR payload..."
              className="min-h-[42px] flex-1 rounded-full border border-white/25 bg-white/10 px-4 text-xs text-white placeholder:text-white/55 outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-full bg-[#0F766E] px-4 text-xs font-semibold text-white"
            >
              Check
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="rounded-full border border-white/90 bg-white/85 px-5 py-2.5 text-xs font-semibold text-[#18201E] backdrop-blur-md">
          Scans safely without opening
        </div>
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-white/90 transition-opacity active:opacity-75"
        >
          <Image className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Choose from photos
        </button>
      </div>
    </div>
  );
}
