use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TermsFinding {
    pub id: String,
    pub title: String,
    pub detail: String,
    pub severity: String,
    pub matched_excerpt: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TermsScanResult {
    pub findings: Vec<TermsFinding>,
    pub alert_count: usize,
    pub note_count: usize,
    pub verdict: String,
    pub summary: String,
}

struct ClauseRule {
    id: &'static str,
    title: &'static str,
    detail: &'static str,
    severity: &'static str,
    phrases: &'static [&'static str],
}

const CLAUSE_RULES: &[ClauseRule] = &[
    ClauseRule {
        id: "data-sharing",
        title: "Shares or sells personal data",
        detail: "This agreement lets the company share or sell your activity with ad partners or data brokers.",
        severity: "alert",
        phrases: &[
            "sell your personal",
            "share with third-party advertisers",
            "advertising partners",
            "data brokers",
            "third-party marketing",
            "monetize your data",
            "behavioral advertising",
            "sell or rent your",
            "share your data with partners",
        ],
    },
    ClauseRule {
        id: "arbitration-waiver",
        title: "Limits your right to go to court",
        detail: "Includes binding arbitration or a class action waiver that restricts how you can settle disputes.",
        severity: "alert",
        phrases: &[
            "binding arbitration",
            "class action waiver",
            "waive your right to",
            "waive any right to participate in a class",
            "jury trial",
            "mandatory arbitration",
        ],
    },
    ClauseRule {
        id: "ai-content-license",
        title: "Broad rights over your uploaded content",
        detail: "Grants a broad or permanent license to reuse your photos, text, or data, including AI training.",
        severity: "alert",
        phrases: &[
            "perpetual, irrevocable",
            "irrevocable license",
            "royalty-free worldwide license",
            "train our ai",
            "machine learning models",
            "artificial intelligence models",
            "train generative",
        ],
    },
    ClauseRule {
        id: "location-tracking",
        title: "Tracks your location or cross-app activity",
        detail: "Allows collecting precise GPS location or following your browsing across other apps and websites.",
        severity: "alert",
        phrases: &[
            "precise geolocation",
            "continuous location",
            "cross-device tracking",
            "across other websites",
            "track your location even when",
            "background location",
        ],
    },
    ClauseRule {
        id: "auto-renewal",
        title: "Automatic billing renewal",
        detail: "Subscriptions may renew and charge your card automatically unless you cancel before the cutoff.",
        severity: "note",
        phrases: &[
            "automatically renew",
            "auto-renew",
            "recurring billing",
            "charged automatically",
            "non-refundable",
            "unless you cancel prior",
        ],
    },
    ClauseRule {
        id: "terms-change",
        title: "Terms can change without warning",
        detail: "The company can update these rules at its sole discretion and treat continued use as agreement.",
        severity: "note",
        phrases: &[
            "change these terms at any time",
            "modify these terms without notice",
            "sole discretion",
            "without prior notice",
            "continued use constitutes acceptance",
        ],
    },
    ClauseRule {
        id: "account-termination",
        title: "Account can be closed anytime",
        detail: "They can suspend or close your account with little notice and limit liability for lost files.",
        severity: "note",
        phrases: &[
            "terminate your account at any time",
            "suspend or terminate",
            "without cause",
            "no liability for loss of data",
        ],
    },
    ClauseRule {
        id: "data-retention",
        title: "Keeps data after you leave",
        detail: "Copies of your information may stay stored in backups or records even after deleting your account.",
        severity: "note",
        phrases: &[
            "retain your data indefinitely",
            "retain copies even after deletion",
            "even after you delete",
            "as long as we deem necessary",
            "residual copies",
        ],
    },
];

fn extract_excerpt(original: &str, lower: &str, needle: &str) -> String {
    let Some(pos) = lower.find(needle) else {
        return String::new();
    };
    let mut start = pos.saturating_sub(28);
    while start > 0 && !original.is_char_boundary(start) {
        start -= 1;
    }
    let mut end = (pos + needle.len() + 42).min(original.len());
    while end < original.len() && !original.is_char_boundary(end) {
        end += 1;
    }
    let snippet = original[start..end].trim().replace(['\n', '\r'], " ");
    format!("...{}...", snippet)
}

pub fn scan_terms_text(raw_text: &str) -> Result<TermsScanResult, String> {
    let trimmed = raw_text.trim();
    if trimmed.is_empty() {
        return Err("Paste a Terms of Service or Privacy Policy section to scan.".to_string());
    }

    let lower = trimmed.to_ascii_lowercase();
    let mut findings: Vec<TermsFinding> = Vec::new();

    for rule in CLAUSE_RULES {
        if let Some(&matched) = rule.phrases.iter().find(|p| lower.contains(*p)) {
            findings.push(TermsFinding {
                id: rule.id.to_string(),
                title: rule.title.to_string(),
                detail: rule.detail.to_string(),
                severity: rule.severity.to_string(),
                matched_excerpt: extract_excerpt(trimmed, &lower, matched),
            });
        }
    }

    let alert_count = findings.iter().filter(|f| f.severity == "alert").count();
    let note_count = findings.iter().filter(|f| f.severity == "note").count();

    let verdict = if alert_count >= 2 {
        "suspicious"
    } else if alert_count == 1 || note_count > 0 {
        "careful"
    } else {
        "safe"
    };

    let summary = if alert_count > 0 {
        format!(
            "Spotted {} high-attention {} and {} {}. Review before agreeing.",
            alert_count,
            if alert_count == 1 { "clause" } else { "clauses" },
            note_count,
            if note_count == 1 { "note" } else { "notes" }
        )
    } else if note_count > 0 {
        format!(
            "No major privacy red flags spotted, with {} standard {} worth reading.",
            note_count,
            if note_count == 1 { "note" } else { "notes" }
        )
    } else {
        "No common sneaky privacy or billing clauses spotted in the pasted text.".to_string()
    };

    Ok(TermsScanResult {
        findings,
        alert_count,
        note_count,
        verdict: verdict.to_string(),
        summary,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spots_high_attention_and_note_clauses() {
        let text = "By continuing, you grant us a perpetual, irrevocable license to train our AI models, \
            agree to binding arbitration, and accept that your plan will automatically renew unless canceled.";
        let res = scan_terms_text(text).unwrap();
        assert_eq!(res.alert_count, 2);
        assert_eq!(res.note_count, 1);
        assert_eq!(res.verdict, "suspicious");
        assert!(res.findings.iter().any(|f| f.id == "ai-content-license"));
        assert!(res.findings.iter().any(|f| f.id == "arbitration-waiver"));
        assert!(res.findings.iter().any(|f| f.id == "auto-renewal"));
    }

    #[test]
    fn returns_safe_for_clean_plain_privacy_promise() {
        let text = "We do not collect personal data, we run offline on your phone, and you can delete local logs anytime.";
        let res = scan_terms_text(text).unwrap();
        assert_eq!(res.alert_count, 0);
        assert_eq!(res.note_count, 0);
        assert_eq!(res.verdict, "safe");
    }
}
