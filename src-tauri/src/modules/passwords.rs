use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneratedPassword {
    pub value: String,
    pub strength: String,
}

/// Phase 4 implementation target: local-only CSPRNG password and passphrase generation.
pub fn generate_password_stub(length: usize) -> GeneratedPassword {
    GeneratedPassword {
        value: "*".repeat(length.clamp(8, 32)),
        strength: "strong".to_string(),
    }
}
