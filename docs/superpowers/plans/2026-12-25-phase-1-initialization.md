# PocketGuard Phase 1: Project Initialization & App Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Initialize `PocketGuard` (`com.nadzz677.pocketguard`) with Tauri v2 (Android enabled), React 19, TypeScript, Vite, Tailwind CSS v4, Rust SQLite + module stubs, our `"P" Monogram` app icon, all Phase 1 UI shells, Kotlin bridge stubs, CI/CD workflows, and deploy/run the initial build on the connected USB Android device (`10AFAT2M2C002JY`).

**Architecture:** Local-first Tauri v2 mobile application with a React 19 + Tailwind CSS v4 frontend communicating via typed Tauri IPC commands to a Rust core (`rusqlite` bundled SQLite + stubbed security modules) and an Android Kotlin bridge under `src-tauri/gen/android/...`. All online lookups default to OFF; no ads, analytics, or external trackers are included.

**Tech Stack:** Tauri v2, Rust (`rustc 1.100.1`), React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, Vitest + jsdom + React Testing Library, Android SDK + NDK `28.2.13676358` + JDK 17 (`C:\Program Files\Eclipse Adoptium\jdk-17.0.18.8-hotspot`).

**Spec:** Approved FigCraft UI kit (`document id: 13`, page `1: PocketGuard Mobile UI Kit`) and Phase 1 specification from the user.

## Global Constraints
- App name: `PocketGuard`; Bundle/Android identifier: `com.nadzz677.pocketguard`.
- Plain-English copy everywhere, zero em dashes, zero scary hacker jargon.
- Zero tracking, zero ads, no account required, and all 3 online checks (`URL lookup`, `File hash lookup`, `Password breach check`) OFF by default.
- Icons: `lucide-react` outline icons only, uniform `24x24px`, `1.75` stroke weight inside `40x40px` `rounded-xl` (`12px`) `#E6F2F0` containers.
- Design tokens: canvas `#F2F4F3` with ultra-subtle sage-mist gradient (`#E8F2EF` -> `#F4F7F5` -> `#EDF3F1`), card `#FFFFFF` (`20px` radius, `1px` `#E5EBE7` hairline), primary charcoal `#18201E`, accent teal `#0F766E`, Safe `#15803D`/`#DCFCE7`, Careful `#B45309`/`#FEF3C7`, Suspicious `#B91C1C`/`#FEE2E2`, plus derived `Dark` theme tokens.
- Mobile-only Tauri plugins (`tauri-plugin-barcode-scanner`) MUST be gated with `cfg(any(target_os = "android", target_os = "ios"))` so desktop `cargo check` and `cargo test` pass cleanly on Windows.

## Review Focus
- **Online-by-default regression:** Fresh SQLite DB initialization must seed all 3 online lookup settings to `false` (`0`) and never make outbound network calls during startup or offline checks.
- **Desktop vs Android build split:** Running `cargo test` on Windows must not fail due to Android-only `tauri-plugin-barcode-scanner` or JNI imports; mobile-only code must be `#[cfg(mobile)]` / `#[cfg(target_os = "android")]` gated.
- **Theme hydration flash:** Switching between `System`, `Light`, and `Dark` must update `data-theme` on `document.documentElement` immediately and persist cleanly without crashing in non-Tauri jsdom test environments.
- **Back-navigation stack on Android:** Pressing back from a sub-screen (tool view or trust page) must return to the previous tab; pressing back from a root tab must open the centered `Leave PocketGuard?` confirmation dialog instead of exiting immediately.
- **App icon generation & mipmaps:** Exporting `"P" Monogram` (`id: 3431` from FigCraft) at `1024x1024` and running `npx tauri icon` must populate both `src-tauri/icons/` and Android launcher mipmaps cleanly without clipping the rounded monogram.

---

### Task 1: Project Scaffold, Dependencies & App Icon

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `.gitignore`
- Create: `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`
- Create: `assets/app-icon.png` (exported from FigCraft node `3431` at `1024w`) + generated `src-tauri/icons/*`

**Interfaces:**
- Produces: npm scripts (`dev`, `build`, `typecheck`, `test`, `tauri`), Tauri v2 workspace config (`com.nadzz677.pocketguard`), and bundled icon assets.

- [ ] **Step 1: Initialize git repo and create frontend config files**
  Create `package.json` (React 19, TypeScript, Vite, Tailwind CSS v4 + `@tailwindcss/vite`, `lucide-react`, `@tauri-apps/api`, `@tauri-apps/cli`, `@tauri-apps/plugin-opener`, `@tauri-apps/plugin-clipboard-manager`, `@tauri-apps/plugin-barcode-scanner`, Vitest, jsdom, `@testing-library/react`, `@testing-library/jest-dom`), `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, and `.gitignore`.
- [ ] **Step 2: Install npm dependencies**
  Run: `npm install`
  Expected: `node_modules` installed cleanly with exit code 0.
- [ ] **Step 3: Export `"P" Monogram` app icon from FigCraft (`id: 3431`)**
  Export `3431` at `size: "1024w"` to `d:\PROJECT\PocketGuard\assets\app-icon.png`, create `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src-tauri/Cargo.toml` (with all requested crates: `rusqlite` bundled, `serde`, `serde_json`, `url`, `idna`, `sha2`, `sha1`, `hex`, `zip`, `rand`, `little_exif`, `reqwest` with `rustls-tls`, plus Tauri v2 plugins), and `src-tauri/build.rs`.
- [ ] **Step 4: Generate Tauri icon set**
  Run: `npx tauri icon assets/app-icon.png`
  Expected: `src-tauri/icons/` populated with PNG/ICO/ICNS icons.

---

### Task 2: Rust SQLite Schema v1, Typed Module Stubs & Tauri Commands

**Files:**
- Create: `src-tauri/src/db.rs`
- Create: `src-tauri/src/modules/mod.rs`, `links.rs`, `messages.rs`, `files.rs`, `metadata.rs`, `passwords.rs`, `redactor.rs`, `terms.rs`, `headers.rs`
- Create: `src-tauri/src/lib.rs`, `src-tauri/src/main.rs`

**Interfaces:**
- Produces:
  - `db::init_db(conn: &Connection) -> Result<(), rusqlite::Error>` creating `check_history`, `account_checklist`, `app_settings` and seeding default-OFF online lookup flags (`online_url_lookup`, `online_hash_lookup`, `online_breach_check` = `"false"`, `theme` = `"system"`, `clipboard_auto_clear` = `"false"`, `app_lock` = `"false"`).
  - Typed request/response structs and stub commands exposed via `tauri::generate_handler![]` (`get_settings`, `set_setting`, `get_history`, `clear_history`, `get_checklist`, `toggle_checklist_item`, `get_app_info`).

- [ ] **Step 1: Write Rust unit tests in `src-tauri/src/db.rs`**
  Test `init_db_creates_tables_and_defaults_online_checks_off`, `set_and_get_setting_roundtrip`, and `history_insert_and_clear_roundtrip` using `Connection::open_in_memory()`.
- [ ] **Step 2: Implement `db.rs`, module stubs under `src-tauri/src/modules/`, `lib.rs`, and `main.rs`**
  Register `tauri_plugin_opener`, `tauri_plugin_clipboard_manager`, and mobile-gated `tauri_plugin_barcode_scanner`.
- [ ] **Step 3: Verify Rust build and tests**
  Run: `cargo check --manifest-path src-tauri/Cargo.toml` and `cargo test --manifest-path src-tauri/Cargo.toml`
  Expected: PASS with 0 errors and all DB + module unit tests passing.

---

### Task 3: Tailwind v4 Design Tokens & Shared UI Components

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/index.css`
- Create: `src/lib/theme.ts`, `src/lib/tauri.ts` (safe Tauri invoke wrapper with browser/test fallback)
- Create: `src/components/ui/Card.tsx`, `VerdictPill.tsx`, `ExplainerBox.tsx`, `TopBar.tsx`, `BottomPillNav.tsx`, `ConfirmDialog.tsx`, `ToggleRow.tsx`, `index.ts`
- Test: `src/components/ui/__tests__/ui.test.tsx`

**Interfaces:**
- Produces: Reusable UI primitives matching FigCraft tokens (including `BottomPillNav` 2-1-2 floating charcoal pill with raised `#0F766E` `+ Scan` circle, `VerdictPill` `safe | careful | suspicious`, `ExplainerBox` `"In simple words"` `#E6F2F0` box, `ConfirmDialog` centered modal).

- [ ] **Step 1: Write Vitest tests for shared UI components**
  Assert `VerdictPill` renders exact plain-English labels (`Safe`, `Be careful`, `Suspicious`), `BottomPillNav` marks the active tab and triggers `onScan`, `ExplainerBox` renders `"In simple words"`, and `ToggleRow` toggles cleanly with accessible `role="switch"`.
- [ ] **Step 2: Implement `tokens.css`, `index.css`, `theme.ts`, `tauri.ts`, and all 7 UI components**
  Include Light and Dark CSS variables, ultra-subtle sage-mist gradient background, and `lucide-react` `24x24` / `1.75` stroke icons.
- [ ] **Step 3: Run frontend tests**
  Run: `npm test`
  Expected: All UI component tests PASS.

---

### Task 4: Feature Shells, Navigation & Exit Dialog

**Files:**
- Create: `src/types/navigation.ts`
- Create: `src/features/onboarding/OnboardingFlow.tsx` (4 slides, slide 3 updated to `"15 everyday tools"`)
- Create: `src/features/home/HomeScreen.tsx`
- Create: `src/features/tools/toolsCatalog.ts`, `ToolsDirectory.tsx`, `ToolPlaceholderView.tsx` (all 15 tools across 3 sections + `All | Links | Files | Phone` filters, Android-focused `System updates`)
- Create: `src/features/scan/QrScannerStub.tsx`
- Create: `src/features/history/HistoryScreen.tsx`
- Create: `src/features/settings/SettingsScreen.tsx`, `TrustPageView.tsx` (`Privacy policy`, `What we do & don't`, `How checks work`, `Terms & conditions`)
- Create: `src/features/exit/ExitConfirmDialog.tsx` (`Leave PocketGuard?` matching the centered dialog reference)
- Create: `src/App.tsx`, `src/main.tsx`
- Test: `src/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: `src/components/ui/*`, `src/lib/theme.ts`, `src/lib/tauri.ts`.
- Produces: Complete navigable Phase 1 app shell with LIFO back navigation and zero em dashes.

- [ ] **Step 1: Write integration tests in `src/__tests__/App.test.tsx`**
  Verify onboarding completion lands on Home, switching to Tools shows all 15 tools and category filter pills work, Settings shows all 3 online checks OFF by default, and opening/closing `Leave PocketGuard?` dialog works cleanly.
- [ ] **Step 2: Implement all feature modules and `App.tsx`**
  Match FigCraft copy, recessed input wells on placeholder tool views, and `Leave PocketGuard?` centered dialog.
- [ ] **Step 3: Verify typecheck, tests, and production build**
  Run: `npm run typecheck`, `npm test`, `npm run build`
  Expected: All PASS with zero TypeScript or Vite errors.

---

### Task 5: Android Init, Kotlin Bridge Stubs & USB Device Run

**Files:**
- Generated: `src-tauri/gen/android/...` (via `npx tauri android init`)
- Create: `src-tauri/gen/android/app/src/main/java/com/nadzz677/pocketguard/PocketGuardBridge.kt` (clean typed stubs for `ACTION_SEND`, SAF picker/saver, Wi-Fi/device checkup, `PackageManager` permissions/updates, BiometricPrompt app lock, system bar sync, haptics, LIFO back press)

- [ ] **Step 1: Initialize Tauri Android project with JDK 17 + SDK + NDK 28.2.13676358**
  Set `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME` in the command session and run `npx tauri android init`.
- [ ] **Step 2: Add `PocketGuardBridge.kt` stubs and regenerate Android icons**
  Run `npx tauri icon assets/app-icon.png` so Android mipmaps carry our `"P" Monogram` icon.
- [ ] **Step 3: Build debug APK and deploy/launch on connected phone (`10AFAT2M2C002JY`)**
  Run `npx tauri android build --debug --target aarch64` (or `adb install -r` + launch) so the user can see PocketGuard running live on their phone!

---

### Task 6: CI/CD Workflows, Documentation & Final Verification

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/release-android.yml`
- Create: `README.md`, `PRIVACY.md`, `TERMS.md`, `SECURITY.md`

- [ ] **Step 1: Create CI/CD workflows and legal/security docs**
  Ensure zero em dashes, clear zero-tracking/zero-ads/opt-in-only promises, and GitHub Secrets placeholders for signed Android releases on `v*` tags.
- [ ] **Step 2: Run full Phase 1 verification suite**
  Run: `npm run typecheck`, `npm run build`, `npm test`, `cargo check --manifest-path src-tauri/Cargo.toml`, `cargo test --manifest-path src-tauri/Cargo.toml`, `cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings`.
  Expected: All commands exit 0 with zero errors or warnings.
- [ ] **Step 3: Commit Phase 1 cleanly and report exact folder tree**
