# Phase 3 Summary: Files, APKs, Photos & Privacy Tools

Phase 3 delivers PocketGuard's offline-first file, photo metadata, and personal privacy toolbox across Rust, Tauri IPC, Android MediaStore file saving, and React UI.

## What Was Built

### 1. Rust Offline Security Engines (`src-tauri/src/modules/`)
- **`files.rs`**:
  - Magic-byte header detection for JPEG, PNG, WebP, GIF, PDF, ZIP/APK, Windows executables, ELF binaries, and plain text.
  - Flags extension mismatches (such as an Android APK renamed to `.pdf`) as `suspicious`.
  - Safe, read-only `zip` archive inspection for `.apk` files without extracting or executing anything (with a 4 MB manifest read cap).
  - Extracts Android permissions from both UTF-8 and UTF-16LE `AndroidManifest.xml` binary string pools and ranks risky spyware permissions (`READ_SMS`, `BIND_ACCESSIBILITY_SERVICE`, `SYSTEM_ALERT_WINDOW`, `REQUEST_INSTALL_PACKAGES`, etc.).
  - Real `SHA-256` fingerprinting (`sha2` + `hex`) and expected-hash verifier (`verify_hash_bytes`).
- **`metadata.rs`**:
  - Pure-Rust photo inspection using `little_exif` + JPEG/PNG dimension parsing.
  - Categorizes fields into **Risky metadata** (GPS coordinates, date & time taken, camera/phone model, editing software, owner/artist, serial number) and **Safe metadata** (dimensions, format, color profile, orientation).
  - Strips EXIF, IPTC, XMP, comment, and PNG text/time metadata (`strip_photo_metadata`) with verified zero leftover personal tags.
  - Supports **Randomize** filename (`photo_<6-hex>.ext` via `rand`) and optional **Randomize GPS location** (replaces real coordinates with a coarse random ocean reference while deleting all personal camera/date tags).
- **`redactor.rs`**:
  - Pure-Rust span-based redactor (zero regex ReDoS risk) hiding Malaysian MyKad, Singapore NRIC, US SSN, mobile/international phone numbers, and credit/debit/bank account numbers with independent category toggles.
- **`terms.rs`**:
  - Offline Terms & Privacy clause scanner detecting 8 high-attention and note-level clause families (data sales, arbitration waivers, AI/perpetual content licenses, location tracking, auto-renewals, unilateral changes, account termination, and post-deletion retention) with matched excerpts.

### 2. Tauri IPC & Android Native File Saving
- Exposed 6 new local-only Tauri IPC commands in `src-tauri/src/lib.rs`: `inspect_file`, `verify_file_hash`, `inspect_photo_meta`, `clean_photo_meta`, `redact_sensitive_text`, and `scan_terms_text`, with a 25 MB input cap and automatic local SQLite `check_history` logging under the `files` category.
- Added `PocketGuardNative.saveFile` (`@JavascriptInterface`) in `MainActivity.kt` using Android `MediaStore` (`Pictures/PocketGuard` and `Downloads/PocketGuard`) with filename sanitization and zero legacy storage permissions required.
- Added typed wrappers, browser/desktop fallbacks (`src/lib/phase3Fallback.ts`), and native clipboard clearing (`clearClipboard()` via `@tauri-apps/plugin-clipboard-manager`) in `src/lib/tauri.ts`.

### 3. Six Interactive Phase 3 UI Screens (`src/features/tools/`)
- **`FileInspectorView.tsx`** (`03.1`): File/APK/photo picker, header-match summary, 3-tab view (`Metadata | Permissions | SHA-256`), Risky vs Safe metadata cards, `Randomize` filename button, `Randomize GPS location` toggle, and `Strip risky metadata & save` flow.
- **`FileHashView.tsx`** (`06.4`): Pick any downloaded file, copy its computed SHA-256, paste an official SHA-256, and see instant green Match or red Mismatch verification.
- **`IdWatermarkView.tsx`** (`06.1`): Real HTML5 Canvas diagonal watermark generator with sample ID preview, `For rental | For bank | For KYC` presets, custom text, `Include today's date` toggle, `Light | Medium | Dark` strength, and `Save copy` / `Share copy` actions.
- **`TextRedactorView.tsx`** (`06.2`): `Redacted | Original` preview switcher, live hidden-item counter, 3 category toggles, and one-tap copy.
- **`TermsScannerView.tsx`** (`06.3`): Recessed terms paste box, Alerts vs Notes bento counters, and plain-English clause breakdown with quoted excerpts.
- **`ClipboardCleanerView.tsx`** (`06.5`): Privacy-first clipboard status (never displays copied passwords on screen), synced `Auto-clear after 60s` countdown toggle, `Clear clipboard now`, and `Check copied link or message` shortcut into `VerdictSheet`.

## Verification Checklist
- `cargo test --manifest-path src-tauri/Cargo.toml`: 27/27 passed
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`: passed cleanly
- `npm run typecheck`, `npm test`, `npm run build`: all passed cleanly
- Debug `aarch64` APK built, installed, and launched on physical Android test device (`10AFAT2M2C002JY`).

## Ready For Phase 4
Next up is **Phase 4: Phone, Accounts & Device Checkup** (`03.2` Wi-Fi & device checkup, `07.1` App permissions, `07.2` CSPRNG Password generator, `07.3` Opt-in Password breach check, `07.4` Private DNS guide, `07.5` SQLite Account checklist, `07.6` 8-scenario Emergency playbook, and `07.7` Android System updates).
