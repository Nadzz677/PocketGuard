import { Flashlight, Image, X } from "lucide-react";
import { useState } from "react";

interface QrScannerStubProps {
  onClose: () => void;
}

export function QrScannerStub({ onClose }: QrScannerStubProps) {
  const [torchOn, setTorchOn] = useState(false);

  return (
    <div className="pg-safe-top pg-page-enter fixed inset-0 z-40 flex flex-col justify-between bg-[#121C1B] px-5 pb-12 text-white">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md"
        >
          <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <h1 className="text-base font-semibold">Scan QR</h1>

        <button
          type="button"
          onClick={() => setTorchOn((v) => !v)}
          aria-label="Toggle torch"
          aria-pressed={torchOn}
          className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md ${
            torchOn ? "border-[#2DD4BF] bg-[#0F766E]/60" : "border-white/25 bg-white/15"
          }`}
        >
          <Flashlight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>

      <div className="mx-auto flex flex-col items-center">
        <div className="relative flex h-60 w-60 items-center justify-center rounded-[26px] border border-white/15 bg-white/5">
          <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-[26px] border-l-[3.5px] border-t-[3.5px] border-[#2DD4BF]" />
          <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-[26px] border-r-[3.5px] border-t-[3.5px] border-[#2DD4BF]" />
          <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-[26px] border-b-[3.5px] border-l-[3.5px] border-[#2DD4BF]" />
          <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-[26px] border-b-[3.5px] border-r-[3.5px] border-[#2DD4BF]" />
          <span className="px-6 text-center text-xs text-white/70">
            Windowed camera scanner ready for Phase 2
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="rounded-full border border-white/90 bg-white/85 px-5 py-2.5 text-xs font-semibold text-[#18201E] backdrop-blur-md">
          Scans safely without opening
        </div>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-white/85"
        >
          <Image className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Choose from photos
        </button>
      </div>
    </div>
  );
}
