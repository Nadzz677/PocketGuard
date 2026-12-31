# PocketGuard Phase 3: Files, APKs, Photos & Privacy Tools Plan

**Goal:** Deliver real, tested, 100% offline-first Rust engines and interactive UI screens for File/APK/Photo Inspector (with risky vs safe metadata, strip, Randomize filename, Randomize GPS), File Hash Verifier, ID Photo Watermark, Sensitive Text Redactor, Terms & Privacy Scanner, and Clipboard Cleaner, with automatic local SQLite history logging and Android file saving.

## Scope & Modules
1. **Rust Offline Engines (`src-tauri/src/modules/`):**
   - `files.rs`: Magic-byte vs extension verification, real `SHA-256` hashing (`sha2` + `hex`), safe APK/ZIP inspection without extraction (`zip`), Android binary manifest permission extraction, and `SHA-256` expected-hash verifier.
   - `metadata.rs`: Pure-Rust photo EXIF inspection (`little_exif` + JPEG/PNG dimension parsing) categorized into Risky (`GPS`, `Date & time`, `Camera/owner`) vs Safe (`Dimensions`, `Format`, `Color profile`), risky metadata stripping, optional generic-region GPS randomization, and `rand`-based random filename generation.
   - `redactor.rs`: Offline redaction for IC/ID numbers, phone numbers, and bank/card numbers with toggleable categories and counts.
   - `terms.rs`: Offline Terms & Privacy clause scanner flagging data sharing, auto-renewals, arbitration waivers, AI/content licenses, and deletion friction.
2. **Tauri IPC & Android Native Helpers (`src-tauri/src/lib.rs`, `src/lib/tauri.ts`, `src/lib/phase3Fallback.ts`):**
   - Commands: `inspect_file`, `verify_file_hash`, `inspect_photo_meta`, `clean_photo_meta`, `redact_sensitive_text`, `scan_terms_text`, `save_clean_file`.
   - Automatic SQLite `check_history` logging (`files` category) for file, hash, metadata, and terms scans.
3. **Interactive UI Views (`src/features/tools/`):**
   - `FileInspectorView.tsx` (`03.1`)
   - `FileHashView.tsx` (`06.4`)
   - `IdWatermarkView.tsx` (`06.1`)
   - `TextRedactorView.tsx` (`06.2`)
   - `TermsScannerView.tsx` (`06.3`)
   - `ClipboardCleanerView.tsx` (`06.5`)

## Verification Strategy
- Rust unit tests (`cargo test`) covering magic-byte mismatch, APK permission parsing, SHA-256 match/mismatch, EXIF inspection & verified zero-risky-metadata stripping, redactor categories, and terms scanner clauses.
- Vitest + React Testing Library tests (`npm test`) covering all 6 Phase 3 views.
- `npm run typecheck`, `npm run build`, `cargo clippy --all-targets -- -D warnings`.
- Debug `aarch64` APK build, install & launch on `10AFAT2M2C002JY`, and commit + push to `origin/main`.
