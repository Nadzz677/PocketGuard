use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderCheckResult {
    pub verdict: String,
    pub spf_status: String,
    pub dkim_status: String,
    pub reply_to_mismatch: bool,
}

/// Phase 2 implementation target: offline raw email header inspection.
pub fn analyze_headers_stub(_raw_headers: &str) -> HeaderCheckResult {
    HeaderCheckResult {
        verdict: "safe".to_string(),
        spf_status: "unknown".to_string(),
        dkim_status: "unknown".to_string(),
        reply_to_mismatch: false,
    }
}
