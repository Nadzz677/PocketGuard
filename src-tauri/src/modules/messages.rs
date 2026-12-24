use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageCheckResult {
    pub verdict: String,
    pub matched_signals: Vec<String>,
}

/// Phase 2 implementation target: offline scam and urgency phrase detection.
pub fn analyze_message_stub(_text: &str) -> MessageCheckResult {
    MessageCheckResult {
        verdict: "safe".to_string(),
        matched_signals: Vec::new(),
    }
}
