use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MetadataField {
    pub label: String,
    pub value: String,
    pub risk: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhotoMetadataReport {
    pub risky: Vec<MetadataField>,
    pub safe: Vec<MetadataField>,
}

/// Phase 3 implementation target: pure-Rust photo EXIF inspection, risky stripping, and optional GPS/filename randomization.
pub fn inspect_photo_metadata_stub() -> PhotoMetadataReport {
    PhotoMetadataReport {
        risky: Vec::new(),
        safe: Vec::new(),
    }
}
