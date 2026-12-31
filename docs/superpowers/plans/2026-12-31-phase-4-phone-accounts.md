# PocketGuard Phase 4: Phone, Accounts & Device Checkup Plan

**Goal:** Implement the remaining 8 interactive PocketGuard tools (leaving zero placeholders in the app), combining pure-Rust CSPRNG password generation and opt-in k-anonymity breach checking (`sha1` + `reqwest`), SQLite-backed account checklist persistence, and a privacy-respecting Android Kotlin native bridge (zero location permission, zero `QUERY_ALL_PACKAGES`) for live device checkup, app permissions audit, Private DNS status, and Android system updates.

## Architecture & Security Principles
1. **Strict Zero-Background-Network Rule:**
   - All 7 offline tools run 100% locally.
   - `Password breach check` stays **OFF by default**. Both UI and Rust enforce `online_breach_check === "true"` in SQLite before making any outbound HTTPS call.
   - Only the first 5 characters of the `SHA-1` hash are sent to `https://api.pwnedpasswords.com/range/{prefix}` with `Add-Padding: true`. Passwords are never saved to SQLite history or logs.
2. **Minimal-Permission Android Native Bridge:**
   - Add `<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />` and `<queries>` for `ACTION_MAIN` + `CATEGORY_LAUNCHER` (plus `com.google.android.gms`, `com.google.android.webview`, `com.android.webview`) in `AndroidManifest.xml`.
   - Zero location permission, zero `QUERY_ALL_PACKAGES`, zero storage permission.
   - Read-only device checks: `KeyguardManager.isDeviceSecure`, `Settings.Global.ADB_ENABLED`, `Build.VERSION.SECURITY_PATCH`, `ConnectivityManager` / `LinkProperties` (Wi-Fi/VPN/captive portal/Private DNS), and `PackageManager` granted dangerous permissions on launcher apps.
   - Settings deep-link helper (`openAndroidSettings`) for Wi-Fi, Security, Developer Options, System Updates, and per-app App Info (`ACTION_APPLICATION_DETAILS_SETTINGS`).

## Implementation Breakdown
1. **Rust Engine (`src-tauri/src/modules/passwords.rs` + `src-tauri/src/lib.rs`):**
   - `generate_password` (CSPRNG via `rand::rngs::OsRng`, random password + passphrase modes, entropy bits & strength label).
   - `hash_password_sha1_parts` & `parse_hibp_range_response` (pure unit-testable k-anonymity logic) + async `check_password_breach` Tauri command gated by SQLite `online_breach_check`.
   - Unit tests for length/charset guarantees, passphrase generation, SHA-1 prefix/suffix splitting, HIBP response parsing, and opt-in guard.
2. **Android Kotlin Bridge (`PocketGuardBridge.kt`, `MainActivity.kt`, `AndroidManifest.xml`):**
   - `getDeviceCheckup()`, `getAppPermissions()`, `getSystemUpdates()`, `openAndroidSettings(target, packageName)`.
3. **Frontend IPC & Fallbacks (`src/lib/phase4Fallback.ts`, `src/lib/tauri.ts`):**
   - Typed wrappers for password generator, opt-in breach check, SQLite checklist (`loadChecklist`, `setChecklistItem`), and Android native device/app/update queries (with realistic non-native fallbacks for Vitest/browser).
4. **8 Interactive UI Views (`src/features/tools/`) + Live Home Score (`HomeScreen.tsx`):**
   - `WifiCheckupView.tsx` (`03.2`) + dynamic `HomeScreen.tsx` score card
   - `AppPermissionsView.tsx` (`07.1`)
   - `PasswordGeneratorView.tsx` (`07.2`)
   - `PasswordBreachView.tsx` (`07.3`)
   - `PrivateDnsView.tsx` (`07.4`)
   - `AccountChecklistView.tsx` (`07.5`)
   - `EmergencyPlaybookView.tsx` (`07.6` — all 8 recovery scenarios)
   - `SystemUpdatesView.tsx` (`07.7`)
5. **Verification & Delivery:**
   - `cargo test`, `cargo clippy --all-targets -- -D warnings` (expect 0 warnings total across the entire crate!)
   - `npm run typecheck`, `npm test` (including new `phase4.test.tsx`), `npm run build`
   - `docs/phase-4-summary.md`
   - Debug `aarch64` APK build, install & launch on `10AFAT2M2C002JY`, and commit + push to `origin/main`.
