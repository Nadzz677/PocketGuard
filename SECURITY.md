# Security Policy

## Reporting a Vulnerability
If you find a security issue in PocketGuard (such as an unintended network request, parser crash on malformed APK/EXIF data, or SQLite/IPC flaw), please open a private security advisory or report it via https://github.com/Nadzz677.

## Security Design Commitments
- Zero network calls when optional online checks are OFF.
- Strict Content Security Policy (CSP) in `src-tauri/tauri.conf.json`.
- APK and archive inspection reads metadata safely without extracting or executing payloads.
- All local SQLite queries use parameterized statements.
- Passwords are generated strictly on-device via CSPRNG (`rand`).
