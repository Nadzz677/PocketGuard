use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileInspectionResult {
    pub file_name: String,
    pub detected_type: String,
    pub sha256: String,
    pub permissions: Vec<String>,
    pub verdict: String,
}

/// Phase 3 implementation target: safe APK/archive inspection without extraction and SHA-256 hashing.
pub fn inspect_file_stub(file_name: &str) -> FileInspectionResult {
    FileInspectionResult {
        file_name: file_name.to_string(),
        detected_type: "unknown".to_string(),
        sha256: String::new(),
        permissions: Vec::new(),
        verdict: "safe".to_string(),
    }
}
