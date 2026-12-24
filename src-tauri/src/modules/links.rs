use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkCheckResult {
    pub normalized_url: String,
    pub cleaned_url: String,
    pub removed_params: Vec<String>,
    pub verdict: String,
    pub reasons: Vec<String>,
}

/// Phase 2 implementation target: strict URL parsing, punycode/lookalike checks, and tracking-tag removal.
pub fn analyze_link_stub(raw_input: &str) -> LinkCheckResult {
    let trimmed = raw_input.trim().to_string();
    LinkCheckResult {
        normalized_url: trimmed.clone(),
        cleaned_url: trimmed,
        removed_params: Vec::new(),
        verdict: "safe".to_string(),
        reasons: vec!["Offline link engine ready for Phase 2.".to_string()],
    }
}
