use serde::{Deserialize, Serialize};
use url::Url;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct LookalikeFinding {
    pub host: String,
    pub suspicious_char: String,
    pub highlight_index: usize,
    pub looks_like_domain: String,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct LinkCheckResult {
    pub normalized_url: String,
    pub cleaned_url: String,
    pub host: String,
    pub removed_params: Vec<String>,
    pub verdict: String,
    pub reasons: Vec<String>,
    pub lookalike: Option<LookalikeFinding>,
}

const TRACKING_EXACT: &[&str] = &[
    "fbclid",
    "gclid",
    "dclid",
    "gbraid",
    "wbraid",
    "igshid",
    "ttclid",
    "twclid",
    "li_fat_id",
    "epik",
    "sccid",
    "share_id",
    "_ga",
    "_gl",
    "mc_cid",
    "mc_eid",
    "msclkid",
    "yclid",
    "ref",
    "ref_src",
    "ref_url",
    "si",
    "spm",
    "mkt_tok",
    "_hsenc",
    "_hsmi",
    "vero_id",
];

const SHORTENERS: &[&str] = &[
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "cutt.ly",
    "rb.gy",
    "ow.ly",
    "is.gd",
    "shorturl.at",
    "rebrand.ly",
];

const HIGH_ABUSE_TLDS: &[&str] = &[
    ".zip", ".mov", ".top", ".xyz", ".click", ".tk", ".ml", ".gq", ".cf", ".work",
];

const KNOWN_BRANDS: &[(&str, &str)] = &[
    ("paypal", "paypal.com"),
    ("google", "google.com"),
    ("apple", "apple.com"),
    ("icloud", "icloud.com"),
    ("amazon", "amazon.com"),
    ("microsoft", "microsoft.com"),
    ("maybank2u", "maybank2u.com.my"),
    ("cimbclicks", "cimbclicks.com.my"),
    ("publicbank", "pbebank.com"),
    ("hongleong", "hlb.com.my"),
    ("touchngo", "touchngo.com.my"),
    ("tngdigital", "touchngo.com.my"),
    ("poslaju", "pos.com.my"),
    ("dhl", "dhl.com"),
    ("fedex", "fedex.com"),
    ("binance", "binance.com"),
    ("whatsapp", "whatsapp.com"),
    ("telegram", "telegram.org"),
    ("instagram", "instagram.com"),
    ("facebook", "facebook.com"),
    ("tiktok", "tiktok.com"),
    ("discord", "discord.com"),
    ("netflix", "netflix.com"),
    ("shopee", "shopee.com"),
    ("lazada", "lazada.com"),
    ("grab", "grab.com"),
];

fn is_tracking_param(key: &str) -> bool {
    let lower = key.to_ascii_lowercase();
    lower.starts_with("utm_") || TRACKING_EXACT.contains(&lower.as_str())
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

fn normalize_confusables(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            '0' => 'o',
            '1' => 'l',
            '3' => 'e',
            '5' => 's',
            'а' | 'А' => 'a', // Cyrillic a
            'е' | 'Е' => 'e', // Cyrillic e
            'о' | 'О' => 'o', // Cyrillic o
            'р' | 'Р' => 'p', // Cyrillic p
            'с' | 'С' => 'c', // Cyrillic c
            'х' | 'Х' => 'x', // Cyrillic x
            'і' | 'І' => 'i', // Cyrillic i
            _ => c.to_ascii_lowercase(),
        })
        .collect::<String>()
        .replace("rn", "m")
        .replace("vv", "w")
}

fn detect_lookalike(raw_host: &str, ascii_host: &str) -> Option<LookalikeFinding> {
    let lower_raw = raw_host.to_lowercase();
    let lower_ascii = ascii_host.to_ascii_lowercase();

    // 1. Check non-ASCII / Punycode homograph characters
    if let Some((idx, ch)) = lower_raw.char_indices().find(|(_, c)| !c.is_ascii()) {
        let folded = normalize_confusables(&lower_raw);
        let target = KNOWN_BRANDS
            .iter()
            .find(|(brand, _)| folded.contains(brand))
            .map(|(_, domain)| (*domain).to_string())
            .unwrap_or_else(|| lower_ascii.clone());
        return Some(LookalikeFinding {
            host: raw_host.to_string(),
            suspicious_char: ch.to_string(),
            highlight_index: idx,
            looks_like_domain: target,
            explanation: format!(
                "Contains a hidden non-English lookalike letter '{}' that can disguise a fake site.",
                ch
            ),
        });
    }

    if lower_ascii.contains("xn--") {
        if let Ok((decoded, _)) = idna::domain_to_unicode(&lower_ascii).pipe_ok() {
            if let Some((idx, ch)) = decoded.char_indices().find(|(_, c)| !c.is_ascii()) {
                return Some(LookalikeFinding {
                    host: decoded.clone(),
                    suspicious_char: ch.to_string(),
                    highlight_index: idx,
                    looks_like_domain: lower_ascii,
                    explanation:
                        "Uses Punycode (xn--) to hide lookalike characters inside the web address."
                            .to_string(),
                });
            }
        }
    }

    // 2. Check digit/letter substitution impersonating known brands (e.g., paypa1-verify.co)
    let folded = normalize_confusables(&lower_ascii);
    for (brand, official_domain) in KNOWN_BRANDS {
        let is_official = lower_ascii == *official_domain
            || lower_ascii.ends_with(&format!(".{}", official_domain));
        if is_official {
            continue;
        }
        if folded.contains(brand) && !lower_ascii.contains(brand) {
            if let Some((idx, ch)) = lower_ascii
                .char_indices()
                .find(|(_, c)| matches!(c, '1' | '0' | '3' | '5'))
            {
                let swap_desc = match ch {
                    '1' => "Uses the number 1 instead of the lowercase letter l to copy a trusted website.",
                    '0' => "Uses the number 0 instead of the letter o to copy a trusted website.",
                    '3' => "Uses the number 3 instead of the letter e to copy a trusted website.",
                    '5' => "Uses the number 5 instead of the letter s to copy a trusted website.",
                    _ => "Uses lookalike characters to copy a trusted website.",
                };
                return Some(LookalikeFinding {
                    host: raw_host.to_string(),
                    suspicious_char: ch.to_string(),
                    highlight_index: idx,
                    looks_like_domain: (*official_domain).to_string(),
                    explanation: swap_desc.to_string(),
                });
            }
        }
    }

    None
}

trait IdnaTupleExt {
    fn pipe_ok(self) -> Result<(String, ()), ()>;
}

impl<E> IdnaTupleExt for (String, Result<(), E>) {
    fn pipe_ok(self) -> Result<(String, ()), ()> {
        match self.1 {
            Ok(()) => Ok((self.0, ())),
            Err(_) => Err(()),
        }
    }
}

fn unwrap_redirect_wrapper(parsed: &Url) -> Option<String> {
    let host = parsed.host_str()?.to_ascii_lowercase();
    let path = parsed.path().to_ascii_lowercase();

    let param_key = if (host == "google.com" || host.ends_with(".google.com")) && path == "/url" {
        Some("q")
    } else if ((host == "l.facebook.com" || host == "lm.facebook.com") && path == "/l.php")
        || host == "l.instagram.com"
    {
        Some("u")
    } else {
        None
    }?;

    for (k, v) in parsed.query_pairs() {
        if k.eq_ignore_ascii_case(param_key) {
            let target = v.trim();
            if target.starts_with("http://") || target.starts_with("https://") {
                return Some(target.to_string());
            }
        }
    }
    None
}

pub fn analyze_link(raw_input: &str) -> Result<LinkCheckResult, String> {
    let trimmed = raw_input.trim();
    if trimmed.is_empty() {
        return Err("Please enter a link to check.".to_string());
    }

    let mut candidate = if trimmed.contains("://") {
        trimmed.to_string()
    } else {
        format!("https://{}", trimmed)
    };

    let mut unwrapped_redirect = false;
    if let Ok(initial_parsed) = Url::parse(&candidate) {
        if let Some(real_target) = unwrap_redirect_wrapper(&initial_parsed) {
            candidate = real_target;
            unwrapped_redirect = true;
        }
    }

    // Preserve raw host before Url normalizes Unicode to punycode
    let raw_host_slice = candidate
        .split("://")
        .nth(1)
        .unwrap_or("")
        .split(['/', '?', '#'])
        .next()
        .unwrap_or("");
    let raw_host = raw_host_slice
        .rsplit('@')
        .next()
        .unwrap_or(raw_host_slice)
        .split(':')
        .next()
        .unwrap_or("");

    let parsed = Url::parse(&candidate)
        .map_err(|_| "That does not look like a valid web address.".to_string())?;

    let host = parsed
        .host_str()
        .ok_or_else(|| "Could not read a website domain from this link.".to_string())?
        .to_string();

    let mut verdict = "safe".to_string();
    let mut reasons: Vec<String> = Vec::new();

    if unwrapped_redirect {
        reasons.push(format!(
            "Unwrapped redirect wrapper to inspect the real destination ({}).",
            host
        ));
    }

    // Credential-in-URL trick (@)
    if !parsed.username().is_empty() || parsed.password().is_some() {
        escalate(&mut verdict, "suspicious");
        reasons.push(
            "Contains '@' in the address, a common trick to disguise the real destination."
                .to_string(),
        );
    }

    // Raw IP address check
    if matches!(parsed.host(), Some(url::Host::Ipv4(_)) | Some(url::Host::Ipv6(_))) {
        escalate(&mut verdict, "suspicious");
        reasons.push(
            "Points directly to a raw IP number instead of a named website.".to_string(),
        );
    }

    // Lookalike / Punycode check
    let lookalike = detect_lookalike(raw_host, &host);
    if let Some(ref finding) = lookalike {
        escalate(&mut verdict, "suspicious");
        reasons.push(format!(
            "Lookalike domain spotted ({}). {}",
            finding.looks_like_domain, finding.explanation
        ));
    }

    // HTTP-only check
    if parsed.scheme() == "http" {
        escalate(&mut verdict, "careful");
        reasons.push("Uses unencrypted HTTP instead of HTTPS.".to_string());
    }

    // Shortener check
    let lower_host = host.to_ascii_lowercase();
    if SHORTENERS.iter().any(|s| lower_host == *s || lower_host.ends_with(&format!(".{}", s))) {
        escalate(&mut verdict, "careful");
        reasons.push("Shortened link hides where it really goes.".to_string());
    }

    // High-abuse TLD + sensitive path keywords
    let lower_path = parsed.path().to_ascii_lowercase();
    let has_sensitive_path = ["login", "verify", "bank", "signin", "secure", "account", "otp"]
        .iter()
        .any(|kw| lower_path.contains(kw) || lower_host.contains(kw));
    if HIGH_ABUSE_TLDS.iter().any(|tld| lower_host.ends_with(tld)) {
        escalate(&mut verdict, if has_sensitive_path { "suspicious" } else { "careful" });
        reasons.push("Uses a domain ending frequently seen in scam links.".to_string());
    }

    // Strip tracking tags
    let mut removed_params: Vec<String> = Vec::new();
    let mut kept_pairs: Vec<(String, String)> = Vec::new();
    for (k, v) in parsed.query_pairs() {
        if is_tracking_param(&k) {
            if !removed_params.contains(&k.to_string()) {
                removed_params.push(k.to_string());
            }
        } else {
            kept_pairs.push((k.to_string(), v.to_string()));
        }
    }

    let mut clean_url = parsed.clone();
    if kept_pairs.is_empty() {
        clean_url.set_query(None);
    } else {
        clean_url.query_pairs_mut().clear().extend_pairs(kept_pairs);
    }

    if !removed_params.is_empty() {
        reasons.push(format!(
            "Removed {} tracking {} ({}).",
            removed_params.len(),
            if removed_params.len() == 1 { "tag" } else { "tags" },
            removed_params.join(", ")
        ));
    }

    if reasons.is_empty() {
        reasons.push("No obvious lookalike characters, trackers, or risky tricks found offline.".to_string());
    }

    Ok(LinkCheckResult {
        normalized_url: parsed.to_string(),
        cleaned_url: clean_url.to_string(),
        host,
        removed_params,
        verdict,
        reasons,
        lookalike,
    })
}

/// Kept for backwards compatibility with Phase 1 tests.
pub fn analyze_link_stub(raw_input: &str) -> LinkCheckResult {
    analyze_link(raw_input).unwrap_or_else(|_| LinkCheckResult {
        normalized_url: raw_input.trim().to_string(),
        cleaned_url: raw_input.trim().to_string(),
        host: String::new(),
        removed_params: Vec::new(),
        verdict: "careful".to_string(),
        reasons: vec!["Could not parse this link.".to_string()],
        lookalike: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cleans_tracking_tags_and_marks_clean_site_safe() {
        let res = analyze_link(
            "https://shop.example.com/item?utm_source=email&fbclid=IwAR3&ref=promo&color=teal",
        )
        .expect("valid link");

        assert_eq!(res.verdict, "safe");
        assert_eq!(res.cleaned_url, "https://shop.example.com/item?color=teal");
        assert_eq!(res.removed_params, vec!["utm_source", "fbclid", "ref"]);
        assert!(res.lookalike.is_none());
    }

    #[test]
    fn spots_digit_lookalike_impersonation() {
        let res = analyze_link("paypa1-verify.co/login").expect("valid link");
        assert_eq!(res.verdict, "suspicious");
        let lookalike = res.lookalike.expect("lookalike finding");
        assert_eq!(lookalike.suspicious_char, "1");
        assert_eq!(lookalike.looks_like_domain, "paypal.com");
    }

    #[test]
    fn spots_cyrillic_homograph_domain() {
        let res = analyze_link("https://p\u{0430}ypal.com/signin").expect("valid link");
        assert_eq!(res.verdict, "suspicious");
        let lookalike = res.lookalike.expect("cyrillic homograph");
        assert_eq!(lookalike.looks_like_domain, "paypal.com");
    }

    #[test]
    fn flags_at_sign_credential_trick_and_ip_address() {
        let at_res = analyze_link("https://paypal.com@evil.example/login").expect("valid link");
        assert_eq!(at_res.verdict, "suspicious");

        let ip_res = analyze_link("http://45.33.32.156/login").expect("valid link");
        assert_eq!(ip_res.verdict, "suspicious");
    }

    #[test]
    fn flags_url_shorteners_as_careful() {
        let res = analyze_link("https://bit.ly/3xExample").expect("valid link");
        assert_eq!(res.verdict, "careful");
    }

    #[test]
    fn unwraps_google_and_facebook_redirect_wrappers() {
        let res = analyze_link(
            "https://www.google.com/url?q=https://paypa1-verify.co/login?ttclid=abc123",
        )
        .expect("valid wrapped link");
        assert_eq!(res.host, "paypa1-verify.co");
        assert_eq!(res.verdict, "suspicious");
        assert_eq!(res.cleaned_url, "https://paypa1-verify.co/login");
        assert!(res.reasons.iter().any(|r| r.contains("Unwrapped redirect")));
    }

    #[test]
    fn rejects_empty_input() {
        assert!(analyze_link("   ").is_err());
    }
}
