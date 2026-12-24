# PocketGuard

PocketGuard (`com.nadzz677.pocketguard`) is a free, ad-free, zero-tracking, local-first Android personal cybersecurity toolbox built with Tauri v2, Rust, React 19, TypeScript, Vite, Tailwind CSS v4, and a Kotlin native bridge.

## Core Principles
- **Local-first by default:** Link checks, lookalike detection, file/APK inspection, photo metadata stripping, sensitive text redaction, and password generation run on your device.
- **No ads, no tracking, no account:** Zero analytics SDKs, zero cloud servers, and no sign-up required.
- **Opt-in online checks only:** URL lookup, file hash lookup, and password breach checks are all OFF by default and only run if you explicitly switch them on.
- **Plain English everywhere:** Calm guidance designed for everyday users, not security jargon.

## Development Commands

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

## Android Development

Ensure `JAVA_HOME` (JDK 17), `ANDROID_HOME`, and `NDK_HOME` are set, then run:

```bash
npx tauri android init
npx tauri android dev
```

## Links
- Privacy: [PRIVACY.md](./PRIVACY.md)
- Terms: [TERMS.md](./TERMS.md)
- Security Policy: [SECURITY.md](./SECURITY.md)
- Developer: https://github.com/Nadzz677
