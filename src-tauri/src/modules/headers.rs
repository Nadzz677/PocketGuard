use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HeaderCheckItem {
    pub title: String,
    pub detail: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HeaderCheckResult {
    pub verdict: String,
    pub from_domain: String,
    pub reply_to_domain: Option<String>,
    pub spf_status: String,
    pub dkim_status: String,
    pub dmarc_status: String,
    pub reply_to_mismatch: bool,
    pub checks: Vec<HeaderCheckItem>,
    pub summary: String,
}

fn extract_domain(header_value: &str) -> Option<String> {
    let candidate = if let Some(start) = header_value.find('<') {
        let rest = &header_value[start + 1..];
        rest.split('>').next().unwrap_or(rest)
    } else {
        header_value
    };
    let domain = candidate
        .split('@')
        .nth(1)?
        .split(|c: char| c.is_whitespace() || c == '>' || c == ';' || c == ',')
        .next()?
        .trim()
        .to_ascii_lowercase();
    if domain.is_empty() {
        None
    } else {
        Some(domain)
    }
}

fn parse_auth_token(auth_results: &str, key: &str) -> String {
    let lower = auth_results.to_ascii_lowercase();
    let needle = format!("{}=", key);
    if let Some(pos) = lower.find(&needle) {
        let rest = &lower[pos + needle.len()..];
        let val = rest
            .split(|c: char| !c.is_ascii_alphabetic())
            .next()
            .unwrap_or("none");
        match val {
            "pass" => "pass".to_string(),
            "fail" | "softfail" | "permerror" => "fail".to_string(),
            "none" | "neutral" => "missing".to_string(),
            _ => "careful".to_string(),
        }
    } else {
        "missing".to_string()
    }
}

pub fn analyze_headers(raw_headers: &str) -> Result<HeaderCheckResult, String> {
    let trimmed = raw_headers.trim();
    if trimmed.is_empty() {
        return Err("Please paste raw email headers to check.".to_string());
    }

    // Unfold RFC 5322 folded headers
    let mut lines: Vec<String> = Vec::new();
    for line in trimmed.lines() {
        if (line.starts_with(' ') || line.starts_with('\t')) && !lines.is_empty() {
            if let Some(last) = lines.last_mut() {
                last.push(' ');
                last.push_str(line.trim());
            }
        } else {
            lines.push(line.trim().to_string());
        }
    }

    let mut from_val = String::new();
    let mut reply_to_val = String::new();
    let mut return_path_val = String::new();
    let mut auth_results = String::new();

    for line in &lines {
        if let Some((name, value)) = line.split_once(':') {
            match name.trim().to_ascii_lowercase().as_str() {
                "from" if from_val.is_empty() => from_val = value.trim().to_string(),
                "reply-to" if reply_to_val.is_empty() => reply_to_val = value.trim().to_string(),
                "return-path" if return_path_val.is_empty() => {
                    return_path_val = value.trim().to_string();
                }
                "authentication-results" => {
                    if !auth_results.is_empty() {
                        auth_results.push(';');
                    }
                    auth_results.push_str(value.trim());
                }
                _ => {}
            }
        }
    }

    let from_domain = extract_domain(&from_val).unwrap_or_default();
    let reply_to_domain = extract_domain(&reply_to_val);
    let return_path_domain = extract_domain(&return_path_val);
    let reply_to_mismatch =
        matches!((&from_domain, &reply_to_domain), (f, Some(r)) if !f.is_empty() && f != r);
    let return_path_mismatch =
        matches!((&from_domain, &return_path_domain), (f, Some(rp)) if !f.is_empty() && f != rp && !rp.ends_with(&format!(".{}", f)));

    let spf_status = parse_auth_token(&auth_results, "spf");
    let dkim_status = parse_auth_token(&auth_results, "dkim");
    let dmarc_status = parse_auth_token(&auth_results, "dmarc");

    let mut checks: Vec<HeaderCheckItem> = Vec::new();

    if reply_to_mismatch {
        checks.push(HeaderCheckItem {
            title: "Reply-To mismatch".to_string(),
            detail: format!(
                "Replies go to {} instead of {}",
                reply_to_domain.as_deref().unwrap_or("another domain"),
                from_domain
            ),
            status: "careful".to_string(),
        });
    } else if !from_domain.is_empty() {
        checks.push(HeaderCheckItem {
            title: "Sender address".to_string(),
            detail: format!("From {}", from_domain),
            status: "pass".to_string(),
        });
    }

    if return_path_mismatch {
        checks.push(HeaderCheckItem {
            title: "Return-Path mismatch".to_string(),
            detail: format!(
                "Bounce address points to {} instead of {}",
                return_path_domain.as_deref().unwrap_or("another domain"),
                from_domain
            ),
            status: "careful".to_string(),
        });
    }

    checks.push(HeaderCheckItem {
        title: "SPF check".to_string(),
        detail: match spf_status.as_str() {
            "pass" => "Sending server matched the sender domain".to_string(),
            "fail" => "Sending server is not authorized for this domain".to_string(),
            _ => "No SPF verification record found in these headers".to_string(),
        },
        status: spf_status.clone(),
    });

    checks.push(HeaderCheckItem {
        title: "DKIM signature".to_string(),
        detail: match dkim_status.as_str() {
            "pass" => "Email carries a valid sender signature".to_string(),
            "fail" => "Sender signature failed verification".to_string(),
            _ => "No sender signature found".to_string(),
        },
        status: dkim_status.clone(),
    });

    checks.push(HeaderCheckItem {
        title: "DMARC policy".to_string(),
        detail: match dmarc_status.as_str() {
            "pass" => "Sender domain lock policy passed".to_string(),
            "fail" => "Sender domain lock policy failed".to_string(),
            _ => "No DMARC result found in these headers".to_string(),
        },
        status: dmarc_status.clone(),
    });

    let verdict = if spf_status == "fail" || dkim_status == "fail" || dmarc_status == "fail" {
        "suspicious"
    } else if reply_to_mismatch || return_path_mismatch || spf_status != "pass" || dkim_status != "pass" {
        "careful"
    } else {
        "safe"
    }
    .to_string();

    let summary = match verdict.as_str() {
        "suspicious" => "Authentication failed. This email may be spoofed.".to_string(),
        "careful" => "Some checks are missing or Reply-To points elsewhere.".to_string(),
        _ => "Sender checks passed cleanly.".to_string(),
    };

    Ok(HeaderCheckResult {
        verdict,
        from_domain,
        reply_to_domain,
        spf_status,
        dkim_status,
        dmarc_status,
        reply_to_mismatch,
        checks,
        summary,
    })
}

pub fn analyze_headers_stub(raw_headers: &str) -> HeaderCheckResult {
    analyze_headers(raw_headers).unwrap_or_else(|_| HeaderCheckResult {
        verdict: "careful".to_string(),
        from_domain: String::new(),
        reply_to_domain: None,
        spf_status: "missing".to_string(),
        dkim_status: "missing".to_string(),
        dmarc_status: "missing".to_string(),
        reply_to_mismatch: false,
        checks: Vec::new(),
        summary: "Please paste raw email headers.".to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flags_reply_to_mismatch_and_missing_dkim_as_careful() {
        let raw = "From: billing@bank-example.com\nReply-To: support@fast-help.co\nAuthentication-Results: spf=pass; dkim=none";
        let res = analyze_headers(raw).expect("valid headers");
        assert_eq!(res.verdict, "careful");
        assert!(res.reply_to_mismatch);
        assert_eq!(res.spf_status, "pass");
        assert_eq!(res.dkim_status, "missing");
    }

    #[test]
    fn flags_spf_fail_as_suspicious() {
        let raw = "From: Security <alert@bank.com>\nAuthentication-Results: spf=fail; dkim=fail";
        let res = analyze_headers(raw).expect("valid headers");
        assert_eq!(res.verdict, "suspicious");
        assert_eq!(res.from_domain, "bank.com");
    }

    #[test]
    fn flags_return_path_mismatch_and_reports_dmarc() {
        let raw = "From: billing@bank.com\nReturn-Path: <bounce@mailer-xyz.top>\nAuthentication-Results: spf=pass; dkim=pass; dmarc=pass";
        let res = analyze_headers(raw).expect("valid headers");
        assert_eq!(res.verdict, "careful");
        assert!(res.checks.iter().any(|c| c.title == "Return-Path mismatch"));
        assert!(res.checks.iter().any(|c| c.title == "DMARC policy" && c.status == "pass"));
    }

    #[test]
    fn marks_clean_authenticated_email_safe() {
        let raw = "From: hello@trusted.org\nReply-To: hello@trusted.org\nAuthentication-Results: spf=pass; dkim=pass; dmarc=pass";
        let res = analyze_headers(raw).expect("valid headers");
        assert_eq!(res.verdict, "safe");
        assert!(!res.reply_to_mismatch);
    }
}
