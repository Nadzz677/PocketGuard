use little_exif::exif_tag::ExifTag;
use little_exif::filetype::FileExtension;
use little_exif::metadata::Metadata;
use little_exif::rational::uR64;
use rand::Rng;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MetadataField {
    pub key: String,
    pub label: String,
    pub value: String,
    pub risk: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhotoMetadataReport {
    pub file_name: String,
    pub format: String,
    pub risky: Vec<MetadataField>,
    pub safe: Vec<MetadataField>,
    pub has_gps: bool,
    pub verdict: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanPhotoOutput {
    pub cleaned_bytes: Vec<u8>,
    pub suggested_file_name: String,
    pub mime_type: String,
    pub removed_count: usize,
    pub randomized_gps_label: Option<String>,
    pub remaining_risky_count: usize,
    pub summary: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum PhotoKind {
    Jpeg,
    Png,
    Webp,
}

impl PhotoKind {
    fn label(self) -> &'static str {
        match self {
            PhotoKind::Jpeg => "JPEG",
            PhotoKind::Png => "PNG",
            PhotoKind::Webp => "WebP",
        }
    }

    fn mime(self) -> &'static str {
        match self {
            PhotoKind::Jpeg => "image/jpeg",
            PhotoKind::Png => "image/png",
            PhotoKind::Webp => "image/webp",
        }
    }

    fn ext(self) -> &'static str {
        match self {
            PhotoKind::Jpeg => "jpg",
            PhotoKind::Png => "png",
            PhotoKind::Webp => "webp",
        }
    }

    fn to_little_exif(self) -> FileExtension {
        match self {
            PhotoKind::Jpeg => FileExtension::JPEG,
            PhotoKind::Png => FileExtension::PNG { as_zTXt_chunk: false },
            PhotoKind::Webp => FileExtension::WEBP,
        }
    }
}

fn detect_photo_kind(bytes: &[u8]) -> Option<PhotoKind> {
    if bytes.len() >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF {
        Some(PhotoKind::Jpeg)
    } else if bytes.len() >= 8 && bytes[..8] == [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] {
        Some(PhotoKind::Png)
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some(PhotoKind::Webp)
    } else {
        None
    }
}

fn extract_dimensions(kind: PhotoKind, bytes: &[u8]) -> Option<(u32, u32)> {
    match kind {
        PhotoKind::Png => {
            if bytes.len() >= 24 && &bytes[12..16] == b"IHDR" {
                let w = u32::from_be_bytes([bytes[16], bytes[17], bytes[18], bytes[19]]);
                let h = u32::from_be_bytes([bytes[20], bytes[21], bytes[22], bytes[23]]);
                return Some((w, h));
            }
            None
        }
        PhotoKind::Jpeg => {
            let mut i = 2;
            while i + 4 < bytes.len() {
                if bytes[i] != 0xFF {
                    i += 1;
                    continue;
                }
                while i < bytes.len() && bytes[i] == 0xFF {
                    i += 1;
                }
                if i >= bytes.len() {
                    break;
                }
                let marker = bytes[i];
                i += 1;
                if marker == 0xD9 || marker == 0xDA {
                    break;
                }
                if (0xD0..=0xD8).contains(&marker) || marker == 0x01 {
                    continue;
                }
                if i + 2 > bytes.len() {
                    break;
                }
                let seg_len = u16::from_be_bytes([bytes[i], bytes[i + 1]]) as usize;
                if seg_len < 2 || i + seg_len > bytes.len() {
                    break;
                }
                let is_sof = matches!(
                    marker,
                    0xC0 | 0xC1 | 0xC2 | 0xC3 | 0xC5 | 0xC6 | 0xC7 | 0xC9 | 0xCA | 0xCB
                );
                if is_sof && seg_len >= 7 {
                    let h = u16::from_be_bytes([bytes[i + 3], bytes[i + 4]]) as u32;
                    let w = u16::from_be_bytes([bytes[i + 5], bytes[i + 6]]) as u32;
                    return Some((w, h));
                }
                i += seg_len;
            }
            None
        }
        PhotoKind::Webp => None,
    }
}

fn dms_to_decimal(vals: &[uR64]) -> Option<f64> {
    if vals.len() < 3 {
        return None;
    }
    let to_f64 = |r: &uR64| {
        if r.denominator == 0 {
            0.0
        } else {
            r.nominator as f64 / r.denominator as f64
        }
    };
    Some(to_f64(&vals[0]) + to_f64(&vals[1]) / 60.0 + to_f64(&vals[2]) / 3600.0)
}

fn clean_str(s: &str) -> String {
    s.trim_matches('\0').trim().to_string()
}

pub fn inspect_photo_metadata(file_name: &str, bytes: &[u8]) -> Result<PhotoMetadataReport, String> {
    let Some(kind) = detect_photo_kind(bytes) else {
        return Err("Unsupported photo format. Choose a JPEG, PNG, or WebP photo.".to_string());
    };

    let mut risky: Vec<MetadataField> = Vec::new();
    let mut safe: Vec<MetadataField> = Vec::new();

    if let Some((w, h)) = extract_dimensions(kind, bytes) {
        safe.push(MetadataField {
            key: "dimensions".to_string(),
            label: "Dimensions".to_string(),
            value: format!("{} x {} px", w, h),
            risk: "safe".to_string(),
            detail: "Standard image size. Does not identify you.".to_string(),
        });
    }

    safe.push(MetadataField {
        key: "format".to_string(),
        label: "Format".to_string(),
        value: kind.label().to_string(),
        risk: "safe".to_string(),
        detail: "Image encoding format.".to_string(),
    });

    let mut lat_ref: Option<String> = None;
    let mut lon_ref: Option<String> = None;
    let mut lat_val: Option<f64> = None;
    let mut lon_val: Option<f64> = None;
    let mut make: Option<String> = None;
    let mut model: Option<String> = None;
    let mut taken_date: Option<String> = None;
    let mut software: Option<String> = None;
    let mut owner_or_artist: Option<String> = None;
    let mut serial: Option<String> = None;
    let mut color_space: Option<String> = None;
    let mut orientation: Option<u16> = None;

    if let Ok(meta) = Metadata::new_from_vec(&bytes.to_vec(), kind.to_little_exif()) {
        for tag in &meta {
            match tag {
                ExifTag::GPSLatitudeRef(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() {
                        lat_ref = Some(s);
                    }
                }
                ExifTag::GPSLongitudeRef(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() {
                        lon_ref = Some(s);
                    }
                }
                ExifTag::GPSLatitude(v) => {
                    lat_val = dms_to_decimal(v);
                }
                ExifTag::GPSLongitude(v) => {
                    lon_val = dms_to_decimal(v);
                }
                ExifTag::Make(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() {
                        make = Some(s);
                    }
                }
                ExifTag::Model(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() {
                        model = Some(s);
                    }
                }
                ExifTag::DateTimeOriginal(v) | ExifTag::CreateDate(v) | ExifTag::ModifyDate(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() && taken_date.is_none() {
                        taken_date = Some(s);
                    }
                }
                ExifTag::Software(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() {
                        software = Some(s);
                    }
                }
                ExifTag::Artist(v) | ExifTag::OwnerName(v) | ExifTag::Copyright(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() && owner_or_artist.is_none() {
                        owner_or_artist = Some(s);
                    }
                }
                ExifTag::SerialNumber(v) | ExifTag::LensSerialNumber(v) => {
                    let s = clean_str(v);
                    if !s.is_empty() && serial.is_none() {
                        serial = Some(s);
                    }
                }
                ExifTag::ColorSpace(v) => {
                    if let Some(&code) = v.first() {
                        color_space = Some(if code == 1 {
                            "sRGB".to_string()
                        } else {
                            format!("Profile {}", code)
                        });
                    }
                }
                ExifTag::Orientation(v) => {
                    orientation = v.first().copied();
                }
                _ => {}
            }
        }
    }

    let has_gps = lat_val.is_some() && lon_val.is_some();
    if let (Some(lat), Some(lon)) = (lat_val, lon_val) {
        let ns = lat_ref.unwrap_or_else(|| "N".to_string());
        let ew = lon_ref.unwrap_or_else(|| "E".to_string());
        risky.push(MetadataField {
            key: "gps".to_string(),
            label: "GPS location".to_string(),
            value: format!("{:.4} {}, {:.4} {}", lat, ns, lon, ew),
            risk: "risky".to_string(),
            detail: "Can pinpoint the street or home where this photo was taken.".to_string(),
        });
    }

    if let Some(dt) = taken_date {
        risky.push(MetadataField {
            key: "datetime".to_string(),
            label: "Date & time taken".to_string(),
            value: dt,
            risk: "risky".to_string(),
            detail: "Reveals the exact time and daily routine when you took this photo.".to_string(),
        });
    }

    if make.is_some() || model.is_some() {
        let device = match (make, model) {
            (Some(mk), Some(md)) if md.to_ascii_lowercase().starts_with(&mk.to_ascii_lowercase()) => md,
            (Some(mk), Some(md)) => format!("{} {}", mk, md),
            (Some(mk), None) => mk,
            (None, Some(md)) => md,
            (None, None) => String::new(),
        };
        if !device.is_empty() {
            risky.push(MetadataField {
                key: "device".to_string(),
                label: "Camera & phone model".to_string(),
                value: device,
                risk: "risky".to_string(),
                detail: "Shows the phone or camera model used to shoot this image.".to_string(),
            });
        }
    }

    if let Some(sw) = software {
        risky.push(MetadataField {
            key: "software".to_string(),
            label: "Editing software".to_string(),
            value: sw,
            risk: "risky".to_string(),
            detail: "Reveals the OS version or app used to save this photo.".to_string(),
        });
    }

    if let Some(owner) = owner_or_artist {
        risky.push(MetadataField {
            key: "owner".to_string(),
            label: "Author / owner name".to_string(),
            value: owner,
            risk: "risky".to_string(),
            detail: "Embedded personal or copyright name inside the file.".to_string(),
        });
    }

    if let Some(sn) = serial {
        risky.push(MetadataField {
            key: "serial".to_string(),
            label: "Camera serial number".to_string(),
            value: sn,
            risk: "risky".to_string(),
            detail: "Unique hardware serial number that can link photos to one camera.".to_string(),
        });
    }

    if let Some(cs) = color_space {
        safe.push(MetadataField {
            key: "colorSpace".to_string(),
            label: "Color profile".to_string(),
            value: cs,
            risk: "safe".to_string(),
            detail: "Keeps colors accurate on phones and screens.".to_string(),
        });
    }

    if let Some(orient) = orientation {
        safe.push(MetadataField {
            key: "orientation".to_string(),
            label: "Orientation".to_string(),
            value: format!("Normal ({})", orient),
            risk: "safe".to_string(),
            detail: "Keeps the photo right-side up.".to_string(),
        });
    }

    let verdict = if has_gps {
        "suspicious"
    } else if !risky.is_empty() {
        "careful"
    } else {
        "safe"
    };

    let summary = if has_gps {
        format!(
            "GPS coordinates and {} hidden {} found. Strip risky metadata before sharing.",
            risky.len(),
            if risky.len() == 1 { "detail" } else { "details" }
        )
    } else if !risky.is_empty() {
        format!(
            "{} hidden camera or timestamp {} found. You can strip them in one tap.",
            risky.len(),
            if risky.len() == 1 { "detail" } else { "details" }
        )
    } else {
        "No GPS, camera model, or hidden personal metadata found in this photo.".to_string()
    };

    Ok(PhotoMetadataReport {
        file_name: file_name.to_string(),
        format: kind.label().to_string(),
        risky,
        safe,
        has_gps,
        verdict: verdict.to_string(),
        summary,
    })
}

fn strip_jpeg_metadata_segments(bytes: &[u8]) -> Vec<u8> {
    if bytes.len() < 4 || bytes[0] != 0xFF || bytes[1] != 0xD8 {
        return bytes.to_vec();
    }
    let mut out = Vec::with_capacity(bytes.len());
    out.extend_from_slice(&[0xFF, 0xD8]);
    let mut i = 2;
    while i < bytes.len() {
        if bytes[i] != 0xFF {
            out.extend_from_slice(&bytes[i..]);
            break;
        }
        let marker_start = i;
        while i < bytes.len() && bytes[i] == 0xFF {
            i += 1;
        }
        if i >= bytes.len() {
            break;
        }
        let marker = bytes[i];
        i += 1;
        if marker == 0xDA || marker == 0xD9 {
            out.extend_from_slice(&bytes[marker_start..]);
            break;
        }
        if (0xD0..=0xD8).contains(&marker) || marker == 0x01 {
            out.extend_from_slice(&bytes[marker_start..i]);
            continue;
        }
        if i + 2 > bytes.len() {
            out.extend_from_slice(&bytes[marker_start..]);
            break;
        }
        let seg_len = u16::from_be_bytes([bytes[i], bytes[i + 1]]) as usize;
        if seg_len < 2 || i + seg_len > bytes.len() {
            out.extend_from_slice(&bytes[marker_start..]);
            break;
        }
        let seg_end = i + seg_len;
        // Strip APP1 (EXIF/XMP), APP12, APP13 (IPTC), COM (comments)
        let should_strip = matches!(marker, 0xE1 | 0xEC | 0xED | 0xFE);
        if !should_strip {
            out.extend_from_slice(&bytes[marker_start..seg_end]);
        }
        i = seg_end;
    }
    out
}

fn strip_png_metadata_chunks(bytes: &[u8]) -> Vec<u8> {
    if bytes.len() < 8 || bytes[..8] != [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] {
        return bytes.to_vec();
    }
    let mut out = Vec::with_capacity(bytes.len());
    out.extend_from_slice(&bytes[..8]);
    let mut i = 8;
    while i + 12 <= bytes.len() {
        let len = u32::from_be_bytes([bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]]) as usize;
        let chunk_type = &bytes[i + 4..i + 8];
        let total = 12usize.saturating_add(len);
        if i + total > bytes.len() {
            out.extend_from_slice(&bytes[i..]);
            break;
        }
        let is_meta = matches!(
            chunk_type,
            b"eXIf" | b"tEXt" | b"zTXt" | b"iTXt" | b"tIME"
        );
        if !is_meta {
            out.extend_from_slice(&bytes[i..i + total]);
        }
        i += total;
    }
    out
}

pub fn generate_random_filename(original_name: &str, fallback_ext: &str) -> String {
    let ext = original_name
        .rsplit('.')
        .next()
        .filter(|e| original_name.contains('.') && !e.is_empty() && e.len() <= 8)
        .map(|e| e.to_ascii_lowercase())
        .unwrap_or_else(|| fallback_ext.to_string());
    let mut rng = rand::thread_rng();
    let suffix: u32 = rng.gen_range(0x100000..=0xFFFFFF);
    format!("photo_{:06x}.{}", suffix, ext)
}

fn build_clean_filename(original_name: &str, fallback_ext: &str) -> String {
    if let Some((stem, ext)) = original_name.rsplit_once('.') {
        if !stem.is_empty() && !ext.is_empty() && ext.len() <= 8 {
            return format!("{}_clean.{}", stem, ext.to_ascii_lowercase());
        }
    }
    format!("photo_clean.{}", fallback_ext)
}

/// Strip risky EXIF/text metadata from JPEG, PNG, or WebP photos offline.
pub fn strip_photo_metadata(
    file_name: &str,
    bytes: &[u8],
    randomize_filename: bool,
    randomize_gps: bool,
) -> Result<CleanPhotoOutput, String> {
    strip_photo_metadata_with_name(file_name, bytes, randomize_filename, randomize_gps, None)
}

pub fn strip_photo_metadata_with_name(
    file_name: &str,
    bytes: &[u8],
    randomize_filename: bool,
    randomize_gps: bool,
    preferred_file_name: Option<&str>,
) -> Result<CleanPhotoOutput, String> {
    let Some(kind) = detect_photo_kind(bytes) else {
        return Err("Unsupported photo format. Choose a JPEG, PNG, or WebP photo.".to_string());
    };

    let before = inspect_photo_metadata(file_name, bytes)?;
    let removed_count = before.risky.len();

    let mut cleaned = bytes.to_vec();
    let ext = kind.to_little_exif();
    let _ = Metadata::clear_metadata(&mut cleaned, ext);

    match kind {
        PhotoKind::Jpeg => {
            let _ = Metadata::clear_app12_segment(&mut cleaned, FileExtension::JPEG);
            let _ = Metadata::clear_app13_segment(&mut cleaned, FileExtension::JPEG);
            cleaned = strip_jpeg_metadata_segments(&cleaned);
        }
        PhotoKind::Png => {
            cleaned = strip_png_metadata_chunks(&cleaned);
        }
        PhotoKind::Webp => {}
    }

    let mut randomized_gps_label: Option<String> = None;
    if randomize_gps {
        let mut rng = rand::thread_rng();
        let regions: [(&str, &str, u32, &str, u32); 4] = [
            ("North Pacific (coarse random)", "N", rng.gen_range(20..40), "W", rng.gen_range(135..155)),
            ("South Atlantic (coarse random)", "S", rng.gen_range(20..38), "W", rng.gen_range(15..35)),
            ("Indian Ocean (coarse random)", "S", rng.gen_range(15..30), "E", rng.gen_range(75..95)),
            ("North Atlantic (coarse random)", "N", rng.gen_range(28..42), "W", rng.gen_range(35..55)),
        ];
        let (region_label, lat_ref, lat_deg, lon_ref, lon_deg) =
            regions[rng.gen_range(0..regions.len())];
        let lat_min: u32 = rng.gen_range(0..60);
        let lon_min: u32 = rng.gen_range(0..60);

        let mut meta = Metadata::new();
        meta.set_tag(ExifTag::GPSLatitudeRef(lat_ref.to_string()));
        meta.set_tag(ExifTag::GPSLatitude(vec![
            uR64 { nominator: lat_deg, denominator: 1 },
            uR64 { nominator: lat_min, denominator: 1 },
            uR64 { nominator: 0, denominator: 1 },
        ]));
        meta.set_tag(ExifTag::GPSLongitudeRef(lon_ref.to_string()));
        meta.set_tag(ExifTag::GPSLongitude(vec![
            uR64 { nominator: lon_deg, denominator: 1 },
            uR64 { nominator: lon_min, denominator: 1 },
            uR64 { nominator: 0, denominator: 1 },
        ]));

        if meta.write_to_vec(&mut cleaned, ext).is_ok() {
            randomized_gps_label = Some(format!(
                "{} ({}.{:02} {}, {}.{:02} {})",
                region_label, lat_deg, lat_min, lat_ref, lon_deg, lon_min, lon_ref
            ));
        }
    }

    let after = inspect_photo_metadata(file_name, &cleaned)?;
    let remaining_risky_count = if randomize_gps {
        after.risky.iter().filter(|f| f.key != "gps").count()
    } else {
        after.risky.len()
    };

    let suggested_file_name = if let Some(custom) = preferred_file_name
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let sanitized: String = custom
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-') { c } else { '_' })
            .collect();
        let trimmed_dots = sanitized.trim_start_matches('.');
        if trimmed_dots.is_empty() {
            build_clean_filename(file_name, kind.ext())
        } else {
            trimmed_dots.to_string()
        }
    } else if randomize_filename {
        generate_random_filename(file_name, kind.ext())
    } else {
        build_clean_filename(file_name, kind.ext())
    };

    let summary = if let Some(ref gps_label) = randomized_gps_label {
        format!(
            "Personal metadata removed and GPS replaced with {}.",
            gps_label
        )
    } else if removed_count > 0 {
        format!(
            "Removed {} risky metadata {} cleanly on your phone.",
            removed_count,
            if removed_count == 1 { "field" } else { "fields" }
        )
    } else {
        "Clean copy prepared with zero risky metadata.".to_string()
    };

    Ok(CleanPhotoOutput {
        cleaned_bytes: cleaned,
        suggested_file_name,
        mime_type: kind.mime().to_string(),
        removed_count,
        randomized_gps_label,
        remaining_risky_count,
        summary,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn minimal_jpeg() -> Vec<u8> {
        // Minimal valid JPEG SOI + APP0 + SOF0 (16x12) + SOS + EOI
        vec![
            0xFF, 0xD8, // SOI
            0xFF, 0xE0, 0x00, 0x10, b'J', b'F', b'I', b'F', 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
            0x00, 0x01, 0x00, 0x00, // APP0
            0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x0C, 0x00, 0x10, 0x01, 0x01, 0x11, 0x00, // SOF0 16x12
            0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0xD2, 0xCF, 0x20, // SOS + data
            0xFF, 0xD9, // EOI
        ]
    }

    #[test]
    fn inspects_and_strips_risky_exif_from_jpeg() {
        let mut jpeg = minimal_jpeg();
        let mut meta = Metadata::new();
        meta.set_tag(ExifTag::Make("Google".to_string()));
        meta.set_tag(ExifTag::Model("Pixel 8 Pro".to_string()));
        meta.set_tag(ExifTag::DateTimeOriginal("2026:10:14 14:32:10".to_string()));
        meta.set_tag(ExifTag::GPSLatitudeRef("N".to_string()));
        meta.set_tag(ExifTag::GPSLatitude(vec![
            uR64 { nominator: 3, denominator: 1 },
            uR64 { nominator: 8, denominator: 1 },
            uR64 { nominator: 20, denominator: 1 },
        ]));
        meta.set_tag(ExifTag::GPSLongitudeRef("E".to_string()));
        meta.set_tag(ExifTag::GPSLongitude(vec![
            uR64 { nominator: 101, denominator: 1 },
            uR64 { nominator: 41, denominator: 1 },
            uR64 { nominator: 12, denominator: 1 },
        ]));
        meta.write_to_vec(&mut jpeg, FileExtension::JPEG).unwrap();

        let report = inspect_photo_metadata("IMG_2048.jpg", &jpeg).unwrap();
        assert!(report.has_gps);
        assert_eq!(report.verdict, "suspicious");
        assert!(report.risky.iter().any(|f| f.key == "gps"));
        assert!(report.risky.iter().any(|f| f.key == "datetime"));
        assert!(report.risky.iter().any(|f| f.key == "device"));
        assert!(report.safe.iter().any(|f| f.key == "dimensions" && f.value == "16 x 12 px"));

        let cleaned = strip_photo_metadata("IMG_2048.jpg", &jpeg, true, false).unwrap();
        assert_eq!(cleaned.remaining_risky_count, 0);
        assert!(cleaned.suggested_file_name.starts_with("photo_"));
        assert!(cleaned.suggested_file_name.ends_with(".jpg"));

        let rechecked = inspect_photo_metadata(&cleaned.suggested_file_name, &cleaned.cleaned_bytes).unwrap();
        assert!(!rechecked.has_gps);
        assert!(rechecked.risky.is_empty());
        assert_eq!(rechecked.verdict, "safe");
    }

    #[test]
    fn randomizes_gps_while_removing_personal_camera_tags() {
        let mut jpeg = minimal_jpeg();
        let mut meta = Metadata::new();
        meta.set_tag(ExifTag::Make("Apple".to_string()));
        meta.set_tag(ExifTag::DateTimeOriginal("2026:11:01 09:00:00".to_string()));
        meta.write_to_vec(&mut jpeg, FileExtension::JPEG).unwrap();

        let cleaned = strip_photo_metadata("holiday.jpg", &jpeg, false, true).unwrap();
        assert!(cleaned.randomized_gps_label.is_some());
        assert_eq!(cleaned.remaining_risky_count, 0);
        assert_eq!(cleaned.suggested_file_name, "holiday_clean.jpg");

        let rechecked = inspect_photo_metadata("holiday_clean.jpg", &cleaned.cleaned_bytes).unwrap();
        assert!(rechecked.has_gps);
        assert!(!rechecked.risky.iter().any(|f| f.key == "device"));
        assert!(!rechecked.risky.iter().any(|f| f.key == "datetime"));
    }
}
