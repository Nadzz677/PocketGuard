# PocketGuard

PocketGuard (`com.nadzz677.pocketguard`) is a free, ad-free, zero-tracking, local-first Android personal cybersecurity toolbox built with Tauri v2, Rust, React 19, TypeScript, Vite, Tailwind CSS v4, and a Kotlin native bridge.

## Core Principles
- **Local-first by default:** 17 of 18 tools run 100% offline on your phone, including link checks, lookalike detection, QR safe scanning, message scam checks, email header checks, file/APK inspection, photo metadata cleaning, ID watermarking, sensitive text redaction, terms scanning, password generation, Wi-Fi/device checkup, app permissions audit, system update checks, 14-item account checklist, private DNS guide, and emergency playbook.
- **No ads, no tracking, no account:** Zero analytics SDKs, zero cloud servers, `android:allowBackup="false"`, and no sign-up required.
- **One optional online tool (OFF by default):** Only **Password breach check** can ever contact the internet, and only after you explicitly switch it on. It uses Have I Been Pwned k-anonymity (sending only the first 5 characters of a SHA-1 hash with `Add-Padding: true`, HTTPS only, no redirects).
- **On-device privacy controls:** Built-in Android Biometric App Lock, `FLAG_SECURE` screen privacy mode, 60-second clipboard auto-clear, single-item history deletion, and full local data reset.
- **Plain English everywhere:** Calm guidance designed for everyday users, with zero scary jargon.

## Development Commands

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

## Android Development

Ensure `JAVA_HOME` (JDK 17), `ANDROID_HOME`, and `NDK_HOME` are set, then run:

```bash
npx tauri android init
npx tauri android build --apk --debug --target aarch64
```

## Links
- Privacy: [PRIVACY.md](./PRIVACY.md)
- Terms: [TERMS.md](./TERMS.md)
- Security Policy: [SECURITY.md](./SECURITY.md)
- Developer: https://github.com/Nadzz677
