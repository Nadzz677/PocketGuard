# Security Policy

## Reporting a Vulnerability
If you find a security issue in PocketGuard (such as an unintended network request, parser crash on malformed APK/EXIF data, Android bridge flaw, or SQLite/IPC issue), please open a private security advisory or report it via https://github.com/Nadzz677.

## Security Design Commitments
- Zero network calls when optional **Password breach check** is OFF (enforced in Rust by reading local SQLite state before every request).
- Strict Content Security Policy (CSP) in `src-tauri/tauri.conf.json` (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `withGlobalTauri: false`).
- Hardened Android manifest and WebView: `android:allowBackup="false"`, cleartext traffic disabled in release builds, `allowFileAccess = false`, `allowUniversalAccessFromFileURLs = false`, and strict MIME/size/package-name validation on the Kotlin bridge.
- APK and archive inspection reads metadata safely with bounded caps without extracting or executing payloads.
- Zero `unsafe` Rust blocks; all local SQLite queries use parameterized statements and allowlisted setting keys.
- Passwords are generated strictly on-device via OS CSPRNG (`rand::rngs::OsRng`).
- Optional HIBP k-anonymity client enforces `https_only(true)`, `redirect::Policy::none()`, `Add-Padding: true`, and 10-second timeout.
