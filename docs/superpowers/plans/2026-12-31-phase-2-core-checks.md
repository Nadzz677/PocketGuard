# PocketGuard Phase 2: Core Link, QR & Message Checks Plan

**Goal:** Deliver real, tested, 100% offline-first Rust analysis engines and interactive UI screens for Link Safety, Link Cleaner, Lookalike Viewer, Email Header Check, Message Scam Check, Reusable Verdict Sheet, Windowed QR Safe Scanner, and Android `ACTION_SEND` share receiver, with automatic local SQLite history logging.

## Scope & Modules
1. **Rust Offline Engines (`src-tauri/src/modules/`):**
   - `links.rs`: Strict URL parsing (`url`), Punycode/IDN & confusable character detection (`idna` + digit/homograph impersonation rules), tracking parameter stripping (`utm_*`, `fbclid`, `gclid`, `igshid`, `ref`, etc.), IP-literal URLs, URL shorteners, `@` credential tricks, and HTTP-only warnings.
   - `headers.rs`: Raw email header parser checking `From`, `Reply-To`, `Return-Path`, `SPF`, `DKIM`, and `DMARC` authentication results.
   - `messages.rs`: Offline SMS/chat scam heuristic engine detecting urgency pressure, OTP/PIN/TAC requests, fake bank/parcel/government lures, and embedded links (reusing `links::analyze_link`).
2. **Tauri IPC & Local History (`src-tauri/src/lib.rs`, `src/lib/tauri.ts`):**
   - Commands: `check_link`, `check_email_headers`, `check_message_scam`.
   - Automatic SQLite `check_history` insertion when checks run, updating Home `Recent checks` and `History` live.
3. **Interactive UI & Verdict Sheet (`src/features/`):**
   - Reusable `VerdictSheet` (`Safe` / `Be careful` / `Suspicious`, `"Checked on device"` badge, plain-English reasons, Copy Clean Link, Done).
   - Interactive `LinkCleanerView`, `EmailHeaderView`, `LookalikeViewer`, `MessageScamView`, and live quick-check bar on `HomeScreen`.
4. **QR Safe Scanner & Android `ACTION_SEND` (`src/features/scan/`, `MainActivity.kt`, `AndroidManifest.xml`):**
   - Windowed `@tauri-apps/plugin-barcode-scanner` integration (torch toggle, safe preview without auto-opening, graceful web/desktop fallback).
   - Android `ACTION_SEND` (`text/plain`) intent-filter forwarding shared links/messages into PocketGuard automatically.

## Verification Strategy
- Rust unit tests (`cargo test`) covering every engine rule and edge case.
- Vitest + React Testing Library tests (`npm test`) covering `VerdictSheet`, `LinkCleanerView`, `EmailHeaderView`, `LookalikeViewer`, `MessageScamView`, and Home quick-check flow.
- `npm run typecheck`, `npm run build`, `cargo clippy --all-targets -- -D warnings`.
- Debug `aarch64` APK build, install, and launch on connected USB device, followed by git commit + push to `origin/main`.
