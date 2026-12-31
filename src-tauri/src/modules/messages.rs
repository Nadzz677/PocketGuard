use serde::{Deserialize, Serialize};

use crate::modules::links::{analyze_link, LinkCheckResult};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MessageSignal {
    pub label: String,
    pub detail: String,
    pub severity: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MessageCheckResult {
    pub verdict: String,
    pub signals: Vec<MessageSignal>,
    pub links_found: Vec<LinkCheckResult>,
    pub summary: String,
}

fn escalate(current: &mut String, next: &str) {
    match (current.as_str(), next) {
        ("suspicious", _) => {}
        (_, "suspicious") => *current = "suspicious".to_string(),
        ("careful", _) => {}
        (_, "careful") => *current = "careful".to_string(),
        _ => {}
    }
}

fn extract_urls(text: &str) -> Vec<String> {
    let mut found = Vec::new();
    for token in text.split_whitespace() {
        let cleaned = token.trim_matches(|c: char| matches!(c, '(' | ')' | '[' | ']' | '"' | '\'' | ',' | '.' | '!' | '?'));
        let lower = cleaned.to_ascii_lowercase();
        let looks_like_url = lower.starts_with("http://")
            || lower.starts_with("https://")
            || lower.starts_with("www.")
            || (cleaned.contains('.') && cleaned.contains('/') && !cleaned.contains('@'));
        if looks_like_url && !found.contains(&cleaned.to_string()) {
            found.push(cleaned.to_string());
        }
    }
    found
}

pub fn analyze_message(raw_text: &str) -> Result<MessageCheckResult, String> {
    let trimmed = raw_text.trim();
    if trimmed.is_empty() {
        return Err("Please paste a message to check.".to_string());
    }

    let lower = trimmed.to_ascii_lowercase();
    let mut verdict = "safe".to_string();
    let mut signals: Vec<MessageSignal> = Vec::new();

    // 1. OTP / TAC / PIN request
    let asks_otp = [
        "otp",
        "tac",
        "verification code",
        "6-digit code",
        "security code",
        "share the code",
        "send the code",
        "pin number",
        "cvv",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if asks_otp {
        escalate(&mut verdict, "suspicious");
        signals.push(MessageSignal {
            label: "Asks for a secret code".to_string(),
            detail: "Real banks and support teams never ask you to share an OTP, TAC, or PIN."
                .to_string(),
            severity: "suspicious".to_string(),
        });
    }

    // 2. Remote control or APK install lure
    let asks_apk = [
        ".apk",
        "install this app",
        "download the app",
        "anydesk",
        "teamviewer",
        "screen share",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if asks_apk {
        escalate(&mut verdict, "suspicious");
        signals.push(MessageSignal {
            label: "Pushes an app install or remote access".to_string(),
            detail: "Scammers use APK files and screen-sharing apps to take over phones."
                .to_string(),
            severity: "suspicious".to_string(),
        });
    }

    // 3. Urgency / account threat language
    let urgency = [
        "act now",
        "urgent",
        "immediately",
        "within 24 hours",
        "account suspended",
        "account locked",
        "will be blocked",
        "final notice",
        "legal action",
        "warrant",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if urgency {
        escalate(&mut verdict, "careful");
        signals.push(MessageSignal {
            label: "Uses urgency or fear".to_string(),
            detail: "Scam texts rush you so you tap before double-checking.".to_string(),
            severity: "careful".to_string(),
        });
    }

    // 4. Parcel / prize / bank verification lure
    let lure = [
        "unclaimed parcel",
        "delivery failed",
        "customs fee",
        "verify your account",
        "won a prize",
        "claim your reward",
        "bank account",
        "refund waiting",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if lure {
        escalate(&mut verdict, "careful");
        signals.push(MessageSignal {
            label: "Common scam lure phrase".to_string(),
            detail: "Matches typical fake parcel, prize, or bank verification texts.".to_string(),
            severity: "careful".to_string(),
        });
    }

    // 5. Job-task, crypto, or safe-account transfer scam
    let investment_or_job = [
        "daily commission",
        "part-time likes",
        "telegram task",
        "guaranteed return",
        "usdt",
        "crypto profit",
        "safe account",
        "mule account",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if investment_or_job {
        escalate(&mut verdict, "suspicious");
        signals.push(MessageSignal {
            label: "Job-task or money transfer scam sign".to_string(),
            detail: "Matches common fake job-task, guaranteed crypto profit, or 'safe account' transfer scams."
                .to_string(),
            severity: "suspicious".to_string(),
        });
    }

    // 6. Government, police, or tax impersonation
    let authority_impersonation = [
        "pdrm",
        "lhdn",
        "bank negara",
        "court summons",
        "arrest warrant",
        "tax refund",
        "customs clearance",
    ]
    .iter()
    .any(|kw| lower.contains(kw));
    if authority_impersonation {
        escalate(&mut verdict, "careful");
        signals.push(MessageSignal {
            label: "Claims to be police, tax, or court".to_string(),
            detail: "Government agencies do not settle warrants or tax issues via text links or phone transfers."
                .to_string(),
            severity: "careful".to_string(),
        });
    }

    // 7. Inspect any embedded links
    let mut links_found = Vec::new();
    for url_str in extract_urls(trimmed) {
        if let Ok(link_res) = analyze_link(&url_str) {
            escalate(&mut verdict, &link_res.verdict);
            if link_res.verdict != "safe" {
                signals.push(MessageSignal {
                    label: format!("Risky link inside message ({})", link_res.host),
                    detail: link_res
                        .reasons
                        .first()
                        .cloned()
                        .unwrap_or_else(|| "Inspect this link carefully before tapping.".to_string()),
                    severity: link_res.verdict.clone(),
                });
            }
            links_found.push(link_res);
        }
    }

    let summary = match verdict.as_str() {
        "suspicious" => "Strong scam warning signs found. Do not reply or tap any links.".to_string(),
        "careful" => "Some warning signs found. Verify with the official app or bank first.".to_string(),
        _ => "No common scam patterns spotted offline. Still stay cautious with strangers.".to_string(),
    };

    Ok(MessageCheckResult {
        verdict,
        signals,
        links_found,
        summary,
    })
}

pub fn analyze_message_stub(text: &str) -> MessageCheckResult {
    analyze_message(text).unwrap_or_else(|_| MessageCheckResult {
        verdict: "safe".to_string(),
        signals: Vec::new(),
        links_found: Vec::new(),
        summary: "Please paste a message to check.".to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flags_otp_and_lookalike_link_as_suspicious() {
        let msg = "URGENT: Your bank account is locked. Share your OTP and verify at https://paypa1-verify.co/login within 24 hours.";
        let res = analyze_message(msg).expect("valid message");
        assert_eq!(res.verdict, "suspicious");
        assert!(res.signals.len() >= 3);
        assert_eq!(res.links_found.len(), 1);
        assert_eq!(res.links_found[0].verdict, "suspicious");
    }

    #[test]
    fn marks_normal_friend_text_safe() {
        let res = analyze_message("Hey, are we still meeting for dinner at 7pm tonight?")
            .expect("valid message");
        assert_eq!(res.verdict, "safe");
        assert!(res.signals.is_empty());
    }

    #[test]
    fn flags_job_task_and_authority_impersonation_scams() {
        let msg = "PDRM notice: transfer funds to a safe account now or face an arrest warrant.";
        let res = analyze_message(msg).expect("valid message");
        assert_eq!(res.verdict, "suspicious");
        assert!(res.signals.len() >= 2);
    }

    #[test]
    fn rejects_empty_message() {
        assert!(analyze_message("   ").is_err());
    }
}
