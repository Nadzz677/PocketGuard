# Phase 6B: Whole White-Box Pentest & Security Audit Report

**Target:** PocketGuard (`com.nadzz677.pocketguard`)  
**Audit Date:** 2026-12-31  
**Audit Scope:** Full white-box source review across Android Manifest/Gradle/Kotlin bridge, Tauri v2 capabilities & CSP, Rust backend engines/IPC/SQLite/network client, React/TypeScript frontend, third-party dependencies, and GitHub Actions CI/CD workflows.

---

## 1. Threat Model & Trust Boundaries

| Boundary | Untrusted Input | Protected Asset | Primary Controls |
| --- | --- | --- | --- |
| External Android Apps -> `MainActivity` | `ACTION_SEND` shared text (`EXTRA_TEXT`) | WebView JS execution context, UI availability | 16 KB length cap, `JSONObject.quote` + `\u2028`/`\u2029`/`</` escaping, React text rendering (zero HTML injection sinks) |
| WebView JS -> `PocketGuardNative` Kotlin Bridge | `saveFile`, `openSettings`, `requestBiometricAuth` args | Device storage (`MediaStore`), Android Settings intents, BiometricPrompt | Strict MIME allowlist, 25 MB byte cap, filename sanitization + canonical path check, Android package regex validation |
| WebView JS -> Tauri Rust IPC | Links, messages, email headers, Base64 files/APKs/photos, settings keys, passwords | Local SQLite DB (`pocketguard.db`), CPU/memory, outbound network | Setting key/value allowlist, 25 MB IPC decode cap, bounded APK/EXIF parsing, parameterized SQLite queries, SQLite-gated HIBP opt-in |
| Local Device -> OS / Physical Access | Shoulder surfing, Recents thumbnails, ADB/Cloud backups, other apps | Check history, checklist state, clipboard secrets | `android:allowBackup="false"`, Biometric App Lock (locks immediately on `hidden`), `FLAG_SECURE` screen privacy, 60s clipboard auto-clear |
| Rust Backend -> External Network | HIBP Range API response (only when user opts in) | User password secrecy, transport integrity | 5-char SHA-1 k-anonymity prefix only, `https_only(true)`, `redirect::Policy::none()`, `Add-Padding: true`, 10s timeout |

---

## 2. White-Box Findings & Remediations

| ID | Severity | Area | Finding | Status | Remediation Applied |
| --- | --- | --- | --- | --- | --- |
| **PG-SEC-01** | **High** | `AndroidManifest.xml` | `android:allowBackup` was omitted (defaults to `true` on Android), allowing Google Auto Backup or ADB backup to export `pocketguard.db` off-device. | **Fixed** | Added `android:allowBackup="false"` and `android:fullBackupContent="false"` on `<application>`. |
| **PG-SEC-02** | **Medium** | `src/App.tsx` | Biometric App Lock engaged on `visibilityState === "visible"` instead of `"hidden"`, allowing a 1-frame unlocked flash on resume. | **Fixed** | Immediately calls `setAppLocked(true)` when `document.visibilityState === "hidden"` whenever `app_lock` is ON, then triggers `promptUnlock()` on return. Verified by unit test. |
| **PG-SEC-03** | **Medium** | `MainActivity.kt`, `PocketGuardBridge.kt` | `ACTION_SEND` shared text had no length cap, and `evaluateJavascript` JSON payloads did not escape Unicode line separators (`\u2028`, `\u2029`) or `</`. | **Fixed** | Capped `extractSharedText` to 16,384 chars and added `escapeJsonForJsEval()` on both `dispatchPendingSharedText` and `requestBiometricAuth`. |
| **PG-SEC-04** | **Medium** | `MainActivity.kt` | `PocketGuardNative.saveFile` accepted arbitrary MIME types and unbounded Base64 sizes, and lacked a canonical path check on API < 29 fallback. | **Fixed** | Enforced strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `application/octet-stream`), 25 MB byte / 36 MB Base64 cap, 120-char filename cap, and canonical directory prefix verification. |
| **PG-SEC-05** | **Medium** | `PocketGuardBridge.kt` | `openAndroidSettings("app_details", packageName)` built `Uri.parse("package:$packageName")` without validating package name format. | **Fixed** | Enforced regex `^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$` and max length 128 before constructing `package:` URI; falls back to `ACTION_APPLICATION_SETTINGS`. |
| **PG-SEC-06** | **Medium** | `MainActivity.kt` | WebView security flags were left at platform defaults instead of explicitly disabling file-URL cross-origin access, geolocation, and form-data caching. | **Fixed** | Explicitly configured `allowFileAccess = false`, `allowFileAccessFromFileURLs = false`, `allowUniversalAccessFromFileURLs = false`, `setGeolocationEnabled(false)`, `saveFormData = false` (keeping `allowContentAccess = true` for Android SAF file picker). |
| **PG-SEC-07** | **Medium** | `src-tauri/tauri.conf.json` | Content Security Policy omitted explicit `object-src`, `base-uri`, `form-action`, and `frame-ancestors` directives. | **Fixed** | Tightened CSP to include `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. |
| **PG-SEC-08** | **Low** | `src-tauri/src/modules/passwords.rs` | HIBP `reqwest::Client` allowed default HTTP redirects and did not explicitly enforce `https_only(true)` or validate the 5-char hex prefix before constructing the URL. | **Fixed** | Enabled `.https_only(true)`, `.redirect(reqwest::redirect::Policy::none())`, and strict 5-hex-char prefix validation. |
| **PG-SEC-09** | **Low** | `src-tauri/src/lib.rs`, `src-tauri/src/db.rs` | `set_setting` accepted arbitrary keys and unbounded values; `get_history` accepted unbounded limits; `check_link` accepted arbitrary category strings. | **Fixed** | Added `db::validate_setting()` allowlisting known keys and valid enum/boolean values (`<= 64` chars), clamped `get_history` `limit` to `1..=200`, and allowlisted `check_link` categories. Verified by Rust unit test. |
| **PG-SEC-10** | **Low** | `.github/workflows/release-android.yml` | Workflow granted top-level `contents: write` and removed `release.keystore` only on happy-path completion. | **Fixed** | Scoped top-level permissions to `contents: read` (`contents: write` only on release job) and added `trap 'rm -f release.keystore' EXIT`. |
| **PG-SEC-11** | **Info** | `README.md`, `PRIVACY.md`, `SECURITY.md`, `TERMS.md` | Root policy docs still listed 3 legacy online toggles instead of the final single opt-in `Password breach check` and Phase 5 privacy features. | **Fixed** | Synchronized all 4 policy/readme documents with current implementation. |
| **PG-SEC-12** | **Info** | `package-lock.json` (`npm audit`) | `npm audit --omit=dev` reports **0 production vulnerabilities**. Full `npm audit` flags 5 dev-only advisories in `vitest` (`@vitest/mocker`, `tinypool`) and `jsdom` (`parse5`). | **Triaged** | Confirmed dev-only test runner dependencies (`devDependencies`, never bundled into `dist/` or Android APK). Scheduled for post-v1.0 Vitest v5 / jsdom v31 major migration. |

---

## 3. Verified Clean Security Controls (Zero Issues Found)

- **Zero XSS Sinks:** Static scan across all `src/**/*.ts(x)` found **0 occurrences** of `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, or inline `javascript:` handlers.
- **URL Scheme Protection:** `openExternalUrl()` strictly allows `http://` and `https://` only, blocking `javascript:`, `file://`, `intent://`, and `data:` schemes (verified by Vitest regression test).
- **Zero `unsafe` Rust / Zero Production Panics:** Static scan across `src-tauri/src/**/*.rs` confirmed **0 `unsafe` blocks** and **0 `.unwrap()` / `.expect()` calls** in request-handling paths.
- **Zero Hardcoded Secrets:** Full repository scan confirmed **0 API keys, tokens, passwords, or private keys** in source or config files.
- **SQL Injection Immunity:** All SQLite statements in `src-tauri/src/db.rs` use parameterized queries (`rusqlite::params!`).
- **Minimal Android Permissions:** Only `INTERNET` (used solely when user opts into Password breach check) and `ACCESS_NETWORK_STATE` (local Wi-Fi/Private DNS checkup). Zero location permission and zero `QUERY_ALL_PACKAGES`.
- **Release Build Hardening:** `build.gradle.kts` sets `usesCleartextTraffic = "false"` and `optimization { enable = true }` with ProGuard rules in release builds (`usesCleartextTraffic = "true"` and `isDebuggable = true` are isolated to `debug`).
- **Tauri Capability Minimization:** `withGlobalTauri: false` and minimal permissions (`core:default`, `opener:default`, clipboard read/write/clear only).

---

## 4. Verification Sign-Off

- `cargo test --manifest-path src-tauri/Cargo.toml`: PASS (including `validate_setting` allowlist/bounds test + Phase 6A stress suite)
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`: PASS (0 warnings)
- `npm run typecheck`: PASS (0 errors)
- `npm test`: PASS (including `phase6b_security.test.tsx` URL scheme & background App Lock tests)
- `npm run build`: PASS
- `npm audit --omit=dev`: 0 vulnerabilities
- Debug `aarch64` APK installed and verified on physical Android 17 device (`10AFAT2M2C002JY`).
