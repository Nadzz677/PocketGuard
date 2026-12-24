use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RedactionResult {
    pub redacted_text: String,
    pub hidden_count: usize,
}

/// Phase 3 implementation target: offline masking of IC, phone, and bank/card numbers.
pub fn redact_text_stub(input: &str) -> RedactionResult {
    RedactionResult {
        redacted_text: input.to_string(),
        hidden_count: 0,
    }
}
