use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TermsFinding {
    pub title: String,
    pub detail: String,
    pub severity: String,
}

/// Phase 3 implementation target: offline terms & privacy clause scanner.
pub fn scan_terms_stub(_text: &str) -> Vec<TermsFinding> {
    Vec::new()
}
