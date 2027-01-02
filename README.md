<div align="center">
  <img src="src-tauri/icons/128x128.png" alt="PocketGuard logo" width="96" height="96" />
  <h1>PocketGuard</h1>
  <p>A calm, free, ad-free Android toolbox that helps you check suspicious links, scam texts, files, photos, and phone settings privately on your device.</p>

  <p>
    <a href="https://github.com/Nadzz677/PocketGuard/releases/latest">
      <img src="https://img.shields.io/badge/Download_APK-v1.0.0-0F766E?style=for-the-badge&logo=android&logoColor=white" alt="Download PocketGuard APK" />
    </a>
    <a href="https://github.com/Nadzz677/PocketGuard/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Nadzz677/PocketGuard/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" />
    </a>
    <a href="PRIVACY.md">
      <img src="https://img.shields.io/badge/Privacy-On--Device_First-15803D?style=for-the-badge" alt="On-Device Privacy" />
    </a>
  </p>

  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#whats-new">What's New</a> ·
    <a href="#features">Features</a> ·
    <a href="#what-pocketguard-provides-and-does-not-provide">What It Does</a> ·
    <a href="#tech-stack">Tech Stack</a> ·
    <a href="#privacy-and-usage">Privacy</a> ·
    <a href="#local-development">Development</a>
  </p>
</div>

---

## Overview

Suspicious links, fake parcel texts, spoofed emails, risky APK files, and hidden photo GPS tags show up on everyone's phone. Most safety apps either flood you with scary warnings, show ads, or upload your messages and photos to remote servers.

**PocketGuard** gives you 18 everyday safety tools in one clean, plain-English Android app. There is no account sign-up, no ads, no analytics, and no backend server. Seventeen of the 18 tools run 100% offline on your phone, and the single optional online tool (Password breach check) stays **OFF by default** until you choose to turn it on.

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="PocketGuard Home screen with quick check and phone checkup" width="26%" />
  <img src="docs/screenshots/tools.jpg" alt="PocketGuard 18 offline-first safety tools" width="26%" />
  <img src="docs/screenshots/privacy.jpg" alt="PocketGuard plain-English privacy policy" width="26%" />
</p>

---

## Download and Install (Android)

1. Go to the [latest GitHub Release](https://github.com/Nadzz677/PocketGuard/releases/latest).
2. Download **`PocketGuard-v1.0.0-android.apk`** (you can also verify its SHA-256 hash using `SHA256SUMS.txt`).
3. Open the APK on your Android phone (Android 7.0 or newer) and allow installs from your browser or file manager if asked.
4. Future signed releases install cleanly right over the previous version without losing your saved check history or account checklist progress.

---

## What's New

### v1.0.0
- Initial signed Android release with 18 everyday personal safety tools (17 strictly offline + 1 opt-in online Password breach check, OFF by default).
- Calm minimalist UI with Light, Dark, and System themes, Welcome Tour, Android Share-to-PocketGuard support, and plain-English verdicts.
- Native Android **Biometric App Lock** (locks immediately when backgrounded), **`FLAG_SECURE` screen privacy**, **60-second clipboard auto-clear**, date-grouped local SQLite history with single-item delete, and one-tap **Reset all local data**.
- Hardened Android release build (`android:allowBackup="false"`, cleartext traffic blocked, R8/ProGuard keep rules, and automated signed GitHub Releases on `v*` tags).

---

## Features

- **Links, QR & Messages:**
  - **Link cleaner & safety check:** Strip tracking tags, unwrap redirect wrappers, and spot risky URLs before opening them.
  - **Lookalike viewer:** Catch hidden fake characters (homographs and digit swaps) impersonating well-known domains.
  - **Safe QR scanner:** Preview any QR code destination safely before visiting it, with built-in flashlight toggle.
  - **Message scam check:** Spot OTP tricks, fake job tasks, urgent delivery lures, and authority impersonation offline.
  - **Email header check:** Inspect SPF, DKIM, DMARC, Return-Path, and Reply-To mismatches offline.
- **Files, Photos & Privacy:**
  - **File, APK & photo inspector:** Verify real file signatures (magic bytes), inspect SHA-256 hashes, audit APK permissions, and spot hidden photo GPS/camera metadata.
  - **Photo metadata cleaner:** Remove sensitive EXIF/GPS tags (or randomize GPS coordinates) and save a clean copy to Pictures.
  - **ID photo watermark:** Stamp clear "For verification only" diagonal text onto ID photos before sharing them.
  - **Sensitive text redactor:** Automatically mask IC numbers, phone numbers, card numbers, emails, and bank account labels before sharing screenshots or text.
  - **Terms scanner:** Highlight important privacy and cancellation clauses in long terms text.
- **Passwords & Accounts:**
  - **Local password & passphrase generator:** Generate strong offline passwords and passphrases using a cryptographically secure random generator, with 60-second clipboard auto-clear.
  - **Password breach check (optional, OFF by default):** Opt-in check powered by Have I Been Pwned k-anonymity (only the first 5 characters of a SHA-1 hash are sent with `Add-Padding: true`, HTTPS only, no redirects).
  - **14-item account security checklist:** Step-by-step account hardening tracker saved locally on your phone.
- **Phone Checkup & Guides:**
  - **Wi-Fi & device checkup:** Check screen lock, USB debugging, Android security patch age, captive portal Wi-Fi, Private DNS status, and sensitive app permission counts.
  - **App permissions audit:** Review launcher apps holding camera, microphone, location, contacts, SMS, or call log access (without `QUERY_ALL_PACKAGES`) and jump straight to Android App Info.
  - **System update check:** Inspect Android OS version, security patch date, Google Play services, and WebView version.
  - **Private DNS guide & Emergency playbook:** Plain-English setup guides for blocking scam domains and acting quickly if an account is compromised.
- **On-Device Privacy Controls:**
  - Native Android **Biometric App Lock** (fingerprint, face, or phone PIN), **`FLAG_SECURE` screen privacy** (hides app preview in Recents and blocks screenshots), dark/light status bar sync, and full local data reset.

---

## What PocketGuard Provides and Does Not Provide

### What it provides
- Fast, offline-first checks for links, QR codes, text messages, email headers, files, APKs, and photos.
- Practical privacy tools to scrub photo metadata, watermark ID photos, redact sensitive text, and generate strong passwords locally.
- Plain-English guidance on phone settings, sensitive app permissions, Private DNS, and emergency account recovery.

### What it does not provide
- Not a real-time background antivirus scanner and cannot block incoming calls, SMS messages, or system-wide installs automatically.
- No cloud scanning, no VPN tunnel, and no remote account monitoring.
- Safety checks are best-effort local heuristics designed to help you pause and verify; no tool can guarantee 100% detection of every new scam.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Mobile shell | Tauri v2 (Android) |
| Backend | Rust, `rusqlite` (bundled SQLite), `little_exif`, `zip`, `url`, `idna`, `reqwest` (rustls, HTTPS-only, opt-in HIBP only) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Icons | `lucide-react` |
| Android native bridge | Kotlin, `BiometricPrompt`, `FLAG_SECURE`, `MediaStore`, `ConnectivityManager`, `PackageManager` (minimal permissions) |
| Testing and CI/CD | Vitest (46 tests), Cargo Test (41 tests), Clippy, GitHub Actions (automated CI + signed APK releases on `v*` tags) |

---

## Privacy and Usage

PocketGuard is built so you do not have to trust our servers, because there are none:

- **Zero accounts, zero ads, zero analytics:** No tracking SDKs, no crash uploaders, and no remote database.
- **17 of 18 tools run 100% offline:** Your links, messages, files, photos, check history, and checklist progress stay strictly inside private local SQLite storage on your phone.
- **Strict minimal Android permissions:** Only `INTERNET` (used solely when you opt in to Password breach check) and `ACCESS_NETWORK_STATE`. Zero location permission and zero `QUERY_ALL_PACKAGES`.
- **Hardened release builds:** `android:allowBackup="false"`, cleartext HTTP traffic disabled, strict Content Security Policy, and zero-flash Biometric App Lock when backgrounded.

Read the full documents anytime:
- [Privacy Policy](PRIVACY.md)
- [Terms of Service](TERMS.md)
- [Security Policy](SECURITY.md)

---

## Local Development

### Prerequisites
- Node.js 22+
- Rust stable toolchain (plus `aarch64-linux-android` and `armv7-linux-androideabi` targets for mobile builds)
- Android SDK (Platform 37.0, Build-Tools 36.1.0), NDK `28.2.13676358`, and JDK 17

### Setup and checks

```bash
# Install dependencies
npm ci

# Run frontend checks and tests
npm run typecheck
npm test
npm run build
npm audit --omit=dev

# Run Rust backend checks and tests
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

### Build Android APK

```bash
# Debug APK for local testing
npx tauri android build --apk --debug --target aarch64
```

Signed release APKs and `SHA256SUMS.txt` are built, verified, and published automatically on GitHub whenever a version tag like `v1.0.0` is pushed.

---

## Author and Feedback

Built by **[Nadzz677](https://github.com/Nadzz677)**. Found a bug or have an idea? Open an issue on [GitHub Issues](https://github.com/Nadzz677/PocketGuard/issues).
