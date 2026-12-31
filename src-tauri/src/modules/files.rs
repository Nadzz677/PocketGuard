use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;
use std::io::{Cursor, Read};
use zip::ZipArchive;

const MAX_MANIFEST_BYTES: u64 = 4 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct PermissionFinding {
    pub name: String,
    pub short_name: String,
    pub risk: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileInspectionResult {
    pub file_name: String,
    pub file_size: usize,
    pub declared_extension: String,
    pub detected_type: String,
    pub mime_type: String,
    pub type_matches_extension: bool,
    pub sha256: String,
    pub is_apk: bool,
    pub is_photo: bool,
    pub archive_entries: usize,
    pub permissions: Vec<PermissionFinding>,
    pub warnings: Vec<String>,
    pub verdict: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HashVerifyResult {
    pub computed_sha256: String,
    pub expected_sha256: String,
    pub matches: bool,
    pub valid_expected: bool,
    pub verdict: String,
    pub summary: String,
}

pub fn compute_sha256_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hex::encode(hasher.finalize())
}

fn extract_extension(file_name: &str) -> String {
    file_name
        .rsplit('.')
        .next()
        .filter(|ext| file_name.contains('.') && !ext.is_empty() && ext.len() <= 10)
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default()
}

struct MagicDetection {
    kind: &'static str,
    label: &'static str,
    mime: &'static str,
    is_photo: bool,
}

fn detect_magic(bytes: &[u8]) -> MagicDetection {
    if bytes.len() >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF {
        return MagicDetection {
            kind: "jpeg",
            label: "JPEG image",
            mime: "image/jpeg",
            is_photo: true,
        };
    }
    if bytes.len() >= 8
        && bytes[..8] == [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
    {
        return MagicDetection {
            kind: "png",
            label: "PNG image",
            mime: "image/png",
            is_photo: true,
        };
    }
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        return MagicDetection {
            kind: "webp",
            label: "WebP image",
            mime: "image/webp",
            is_photo: true,
        };
    }
    if bytes.len() >= 6 && (&bytes[0..6] == b"GIF87a" || &bytes[0..6] == b"GIF89a") {
        return MagicDetection {
            kind: "gif",
            label: "GIF image",
            mime: "image/gif",
            is_photo: true,
        };
    }
    if bytes.len() >= 5 && &bytes[0..5] == b"%PDF-" {
        return MagicDetection {
            kind: "pdf",
            label: "PDF document",
            mime: "application/pdf",
            is_photo: false,
        };
    }
    if bytes.len() >= 4
        && (bytes[0..4] == [0x50, 0x4B, 0x03, 0x04]
            || bytes[0..4] == [0x50, 0x4B, 0x05, 0x06]
            || bytes[0..4] == [0x50, 0x4B, 0x07, 0x08])
    {
        return MagicDetection {
            kind: "zip",
            label: "ZIP archive",
            mime: "application/zip",
            is_photo: false,
        };
    }
    if bytes.len() >= 2 && &bytes[0..2] == b"MZ" {
        return MagicDetection {
            kind: "exe",
            label: "Windows executable",
            mime: "application/x-msdownload",
            is_photo: false,
        };
    }
    if bytes.len() >= 4 && bytes[0..4] == [0x7F, b'E', b'L', b'F'] {
        return MagicDetection {
            kind: "elf",
            label: "Linux/Android binary",
            mime: "application/x-elf",
            is_photo: false,
        };
    }

    let sample = &bytes[..bytes.len().min(512)];
    let is_text = !sample.is_empty()
        && sample
            .iter()
            .all(|&b| b == b'\n' || b == b'\r' || b == b'\t' || (0x20..=0x7E).contains(&b));
    if is_text {
        return MagicDetection {
            kind: "text",
            label: "Plain text file",
            mime: "text/plain",
            is_photo: false,
        };
    }

    MagicDetection {
        kind: "unknown",
        label: "Unknown binary",
        mime: "application/octet-stream",
        is_photo: false,
    }
}

fn extension_matches_kind(ext: &str, kind: &str, is_apk: bool) -> bool {
    if ext.is_empty() {
        return true;
    }
    if is_apk {
        return matches!(ext, "apk" | "xapk" | "apks" | "aab");
    }
    match kind {
        "jpeg" => matches!(ext, "jpg" | "jpeg" | "jpe"),
        "png" => ext == "png",
        "webp" => ext == "webp",
        "gif" => ext == "gif",
        "pdf" => ext == "pdf",
        "zip" => matches!(ext, "zip" | "docx" | "xlsx" | "pptx" | "jar" | "odt" | "epub"),
        "exe" => matches!(ext, "exe" | "dll" | "msi"),
        "elf" => matches!(ext, "so" | "bin" | "elf"),
        "text" => matches!(ext, "txt" | "csv" | "json" | "xml" | "md" | "log" | "html" | "eml"),
        _ => true,
    }
}

fn classify_permission(full_name: &str) -> PermissionFinding {
    let short_name = full_name
        .rsplit('.')
        .next()
        .unwrap_or(full_name)
        .to_string();

    let (risk, detail) = match short_name.as_str() {
        "READ_SMS" | "RECEIVE_SMS" => (
            "high",
            "Can read incoming SMS texts, including bank OTP codes.",
        ),
        "SEND_SMS" => (
            "high",
            "Can send text messages without your direct confirmation.",
        ),
        "BIND_ACCESSIBILITY_SERVICE" => (
            "high",
            "Can read everything on your screen and tap buttons for you.",
        ),
        "SYSTEM_ALERT_WINDOW" => (
            "high",
            "Can draw fake screens over banking or login apps.",
        ),
        "REQUEST_INSTALL_PACKAGES" => (
            "high",
            "Can install other apps silently or prompt hidden installs.",
        ),
        "BIND_DEVICE_ADMIN" => (
            "high",
            "Can lock your device or make the app harder to uninstall.",
        ),
        "READ_CALL_LOG" | "PROCESS_OUTGOING_CALLS" => (
            "high",
            "Can read or intercept your phone call history.",
        ),
        "QUERY_ALL_PACKAGES" => (
            "medium",
            "Can see the full list of banking and other apps installed on your phone.",
        ),
        "CAMERA" => ("medium", "Can take photos or record video using your camera."),
        "RECORD_AUDIO" => ("medium", "Can record sound through your microphone."),
        "ACCESS_FINE_LOCATION" | "ACCESS_COARSE_LOCATION" | "ACCESS_BACKGROUND_LOCATION" => (
            "medium",
            "Can access your phone GPS or approximate location.",
        ),
        "READ_CONTACTS" | "WRITE_CONTACTS" => (
            "medium",
            "Can read or edit your saved contacts list.",
        ),
        "READ_PHONE_STATE" => (
            "medium",
            "Can read your phone network state and SIM or call status.",
        ),
        "MANAGE_EXTERNAL_STORAGE" | "READ_EXTERNAL_STORAGE" | "WRITE_EXTERNAL_STORAGE" => (
            "medium",
            "Can browse files and photos stored on your phone.",
        ),
        "RECEIVE_BOOT_COMPLETED" => (
            "medium",
            "Starts automatically in the background whenever your phone restarts.",
        ),
        "INTERNET" | "ACCESS_NETWORK_STATE" => (
            "low",
            "Standard network permission used by most apps.",
        ),
        _ => ("low", "Requested by this Android app package."),
    };

    PermissionFinding {
        name: full_name.to_string(),
        short_name,
        risk: risk.to_string(),
        detail: detail.to_string(),
    }
}

fn extract_permissions_from_manifest_bytes(raw: &[u8]) -> Vec<PermissionFinding> {
    let mut found: BTreeSet<String> = BTreeSet::new();

    // 1. Scan ASCII/UTF-8 runs (covers plain XML and UTF-8 AXML string pools)
    let mut i = 0;
    while i < raw.len() {
        if raw[i].is_ascii_graphic() {
            let start = i;
            while i < raw.len()
                && (raw[i].is_ascii_alphanumeric() || raw[i] == b'.' || raw[i] == b'_')
            {
                i += 1;
            }
            if let Ok(token) = std::str::from_utf8(&raw[start..i]) {
                collect_permission_token(token, &mut found);
            }
        }
        i += 1;
    }

    // 2. Scan UTF-16LE runs (standard Android Binary XML string pool format)
    for offset in 0..2 {
        let mut idx = offset;
        let mut current = String::new();
        while idx + 1 < raw.len() {
            let ch = u16::from_le_bytes([raw[idx], raw[idx + 1]]);
            if ch < 128 {
                let b = ch as u8;
                if b.is_ascii_alphanumeric() || b == b'.' || b == b'_' {
                    current.push(b as char);
                } else {
                    if !current.is_empty() {
                        collect_permission_token(&current, &mut found);
                        current.clear();
                    }
                }
            } else if !current.is_empty() {
                collect_permission_token(&current, &mut found);
                current.clear();
            }
            idx += 2;
        }
        if !current.is_empty() {
            collect_permission_token(&current, &mut found);
        }
    }

    let mut findings: Vec<PermissionFinding> = found
        .into_iter()
        .map(|perm| classify_permission(&perm))
        .collect();

    findings.sort_by(|a, b| {
        let rank = |r: &str| match r {
            "high" => 0,
            "medium" => 1,
            _ => 2,
        };
        rank(&a.risk)
            .cmp(&rank(&b.risk))
            .then_with(|| a.short_name.cmp(&b.short_name))
    });

    findings
}

fn collect_permission_token(token: &str, out: &mut BTreeSet<String>) {
    if let Some(pos) = token.find("android.permission.") {
        let candidate = &token[pos..];
        let trimmed: String = candidate
            .chars()
            .take(128)
            .take_while(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '_')
            .collect();
        if trimmed.len() > "android.permission.".len()
            && trimmed.len() < 128
            && trimmed
                .rsplit('.')
                .next()
                .map(|s| s.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_'))
                .unwrap_or(false)
        {
            out.insert(trimmed);
        }
    }
}

/// Safely inspect file magic bytes, SHA-256 hash, and APK manifest permissions without extracting or executing.
pub fn inspect_file_bytes(file_name: &str, bytes: &[u8]) -> Result<FileInspectionResult, String> {
    if bytes.is_empty() {
        return Err("Selected file is empty.".to_string());
    }

    let sha256 = compute_sha256_hex(bytes);
    let declared_extension = extract_extension(file_name);
    let magic = detect_magic(bytes);

    let mut detected_type = magic.label.to_string();
    let mut mime_type = magic.mime.to_string();
    let mut is_apk = false;
    let mut archive_entries = 0usize;
    let mut permissions: Vec<PermissionFinding> = Vec::new();
    let mut warnings: Vec<String> = Vec::new();

    if magic.kind == "zip" {
        if let Ok(mut archive) = ZipArchive::new(Cursor::new(bytes)) {
            archive_entries = archive.len();
            let mut has_manifest = false;
            let mut has_dex = false;

            for idx in 0..archive.len() {
                if let Ok(entry) = archive.by_index(idx) {
                    let name = entry.name();
                    if name == "AndroidManifest.xml" {
                        has_manifest = true;
                    } else if name.ends_with(".dex") {
                        has_dex = true;
                    }
                }
            }

            if has_manifest || has_dex {
                is_apk = true;
                detected_type = "Android APK package".to_string();
                mime_type = "application/vnd.android.package-archive".to_string();

                if let Ok(manifest_entry) = archive.by_name("AndroidManifest.xml") {
                    let mut manifest_bytes = Vec::new();
                    let _ = manifest_entry
                        .take(MAX_MANIFEST_BYTES)
                        .read_to_end(&mut manifest_bytes);
                    permissions = extract_permissions_from_manifest_bytes(&manifest_bytes);
                }
            }
        }
    }

    let type_matches_extension = extension_matches_kind(&declared_extension, magic.kind, is_apk);

    if !type_matches_extension {
        warnings.push(format!(
            "File name ends in .{} but its real header is {}. Scammers often rename risky files to look harmless.",
            declared_extension, detected_type
        ));
    }

    if magic.kind == "exe" || magic.kind == "elf" {
        warnings.push(format!(
            "This file is a compiled program ({}). Only open it if you trust the exact source.",
            detected_type
        ));
    }

    let high_risk_perms: Vec<&PermissionFinding> =
        permissions.iter().filter(|p| p.risk == "high").collect();
    if !high_risk_perms.is_empty() {
        let names: Vec<&str> = high_risk_perms.iter().map(|p| p.short_name.as_str()).collect();
        warnings.push(format!(
            "This APK requests high-risk permissions ({}) commonly abused by banking or OTP spyware.",
            names.join(", ")
        ));
    }

    let verdict = if (!type_matches_extension && (is_apk || magic.kind == "exe" || magic.kind == "elf"))
        || high_risk_perms.len() >= 2
    {
        "suspicious"
    } else if !type_matches_extension || !high_risk_perms.is_empty() || magic.kind == "exe" || is_apk {
        "careful"
    } else {
        "safe"
    };

    let summary = match verdict {
        "suspicious" => warnings
            .first()
            .cloned()
            .unwrap_or_else(|| "This file has strong warning signs. Do not open or install it.".to_string()),
        "careful" => warnings.first().cloned().unwrap_or_else(|| {
            if is_apk {
                "Android app package detected. Review its permissions carefully before installing.".to_string()
            } else {
                "Double-check where this file came from before opening it.".to_string()
            }
        }),
        _ => format!(
            "{} header matches its file name. SHA-256 fingerprint computed offline.",
            detected_type
        ),
    };

    Ok(FileInspectionResult {
        file_name: file_name.to_string(),
        file_size: bytes.len(),
        declared_extension,
        detected_type,
        mime_type,
        type_matches_extension,
        sha256,
        is_apk,
        is_photo: magic.is_photo,
        archive_entries,
        permissions,
        warnings,
        verdict: verdict.to_string(),
        summary,
    })
}

pub fn verify_hash_bytes(bytes: &[u8], expected_hash: &str) -> Result<HashVerifyResult, String> {
    if bytes.is_empty() {
        return Err("Selected file is empty.".to_string());
    }
    let computed = compute_sha256_hex(bytes);
    let cleaned_expected: String = expected_hash
        .trim()
        .strip_prefix("sha256:")
        .or_else(|| expected_hash.trim().strip_prefix("SHA256:"))
        .unwrap_or(expected_hash.trim())
        .chars()
        .filter(|c| !c.is_whitespace())
        .collect::<String>()
        .to_ascii_lowercase();

    let valid_expected =
        cleaned_expected.len() == 64 && cleaned_expected.chars().all(|c| c.is_ascii_hexdigit());

    if !valid_expected {
        return Ok(HashVerifyResult {
            computed_sha256: computed,
            expected_sha256: cleaned_expected,
            matches: false,
            valid_expected: false,
            verdict: "careful".to_string(),
            summary: "Paste a full 64-character SHA-256 hash to compare with this file.".to_string(),
        });
    }

    let matches = computed == cleaned_expected;
    let (verdict, summary) = if matches {
        (
            "safe",
            "Exact match. This file matches the official SHA-256 fingerprint and was not modified.",
        )
    } else {
        (
            "suspicious",
            "Mismatch. This file does not match the expected SHA-256 fingerprint. Do not install or run it.",
        )
    };

    Ok(HashVerifyResult {
        computed_sha256: computed,
        expected_sha256: cleaned_expected,
        matches,
        valid_expected: true,
        verdict: verdict.to_string(),
        summary: summary.to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use zip::write::SimpleFileOptions;

    fn make_mock_apk(manifest_payload: &[u8]) -> Vec<u8> {
        let mut cursor = Cursor::new(Vec::new());
        {
            let mut zip_writer = zip::ZipWriter::new(&mut cursor);
            let opts = SimpleFileOptions::default();
            zip_writer.start_file("AndroidManifest.xml", opts).unwrap();
            zip_writer.write_all(manifest_payload).unwrap();
            zip_writer.start_file("classes.dex", opts).unwrap();
            zip_writer.write_all(b"dex\n035\0").unwrap();
            zip_writer.finish().unwrap();
        }
        cursor.into_inner()
    }

    #[test]
    fn detects_valid_png_and_hash() {
        let png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01];
        let res = inspect_file_bytes("receipt.png", &png).unwrap();
        assert_eq!(res.detected_type, "PNG image");
        assert!(res.type_matches_extension);
        assert!(res.is_photo);
        assert!(!res.is_apk);
        assert_eq!(res.verdict, "safe");
        assert_eq!(res.sha256.len(), 64);
    }

    #[test]
    fn flags_disguised_apk_as_pdf_suspicious() {
        let apk = make_mock_apk(b"android.permission.INTERNET");
        let res = inspect_file_bytes("wedding-invite.pdf", &apk).unwrap();
        assert!(res.is_apk);
        assert!(!res.type_matches_extension);
        assert_eq!(res.verdict, "suspicious");
        assert!(!res.warnings.is_empty());
    }

    #[test]
    fn extracts_utf16le_android_permissions_from_apk() {
        let text = "android.permission.READ_SMS\0android.permission.BIND_ACCESSIBILITY_SERVICE\0android.permission.INTERNET";
        let utf16: Vec<u8> = text
            .encode_utf16()
            .flat_map(|u| u.to_le_bytes())
            .collect();
        let apk = make_mock_apk(&utf16);
        let res = inspect_file_bytes("parcel-tracker.apk", &apk).unwrap();
        assert!(res.is_apk);
        assert_eq!(res.verdict, "suspicious");
        assert!(res.permissions.iter().any(|p| p.short_name == "READ_SMS" && p.risk == "high"));
        assert!(res
            .permissions
            .iter()
            .any(|p| p.short_name == "BIND_ACCESSIBILITY_SERVICE" && p.risk == "high"));
    }

    #[test]
    fn verifies_sha256_match_and_mismatch() {
        let data = b"PocketGuard local verification test";
        let expected = compute_sha256_hex(data);
        let ok = verify_hash_bytes(data, &format!("  SHA256:{}  ", expected.to_uppercase())).unwrap();
        assert!(ok.matches);
        assert!(ok.valid_expected);
        assert_eq!(ok.verdict, "safe");

        let bad = verify_hash_bytes(data, &"0".repeat(64)).unwrap();
        assert!(!bad.matches);
        assert!(bad.valid_expected);
        assert_eq!(bad.verdict, "suspicious");

        let invalid = verify_hash_bytes(data, "not-a-hash").unwrap();
        assert!(!invalid.valid_expected);
        assert_eq!(invalid.verdict, "careful");
    }
}
