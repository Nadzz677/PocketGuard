use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RedactionOptions {
    pub hide_ic: bool,
    pub hide_phone: bool,
    pub hide_bank_card: bool,
    #[serde(default = "default_true")]
    pub hide_email: bool,
}

fn default_true() -> bool {
    true
}

impl Default for RedactionOptions {
    fn default() -> Self {
        Self {
            hide_ic: true,
            hide_phone: true,
            hide_bank_card: true,
            hide_email: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RedactionResult {
    pub redacted_text: String,
    pub hidden_count: usize,
    pub ic_count: usize,
    pub phone_count: usize,
    pub bank_card_count: usize,
    pub email_count: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum MatchKind {
    Email,
    Ic,
    Card,
    Phone,
}

#[derive(Debug, Clone)]
struct SpanMatch {
    start: usize,
    end: usize,
    kind: MatchKind,
}

fn is_word_boundary_before(bytes: &[u8], idx: usize) -> bool {
    idx == 0 || !bytes[idx - 1].is_ascii_alphanumeric()
}

fn is_word_boundary_after(bytes: &[u8], idx: usize) -> bool {
    idx >= bytes.len() || !bytes[idx].is_ascii_alphanumeric()
}

fn is_valid_mykad_digits(digits: &str) -> bool {
    if digits.len() != 12 || !digits.bytes().all(|b| b.is_ascii_digit()) {
        return false;
    }
    let month: u32 = digits[2..4].parse().unwrap_or(0);
    let day: u32 = digits[4..6].parse().unwrap_or(0);
    (1..=12).contains(&month) && (1..=31).contains(&day)
}

fn find_ic_matches(text: &str) -> Vec<SpanMatch> {
    let bytes = text.as_bytes();
    let len = bytes.len();
    let mut matches = Vec::new();
    let mut i = 0;

    while i < len {
        if !is_word_boundary_before(bytes, i) {
            i += 1;
            continue;
        }

        // Malaysian MyKad with dashes: 950123-14-5678
        if i + 14 <= len
            && bytes[i..i + 6].iter().all(|b| b.is_ascii_digit())
            && bytes[i + 6] == b'-'
            && bytes[i + 7..i + 9].iter().all(|b| b.is_ascii_digit())
            && bytes[i + 9] == b'-'
            && bytes[i + 10..i + 14].iter().all(|b| b.is_ascii_digit())
            && is_word_boundary_after(bytes, i + 14)
        {
            let compact = format!("{}{}{}", &text[i..i + 6], &text[i + 7..i + 9], &text[i + 10..i + 14]);
            if is_valid_mykad_digits(&compact) {
                matches.push(SpanMatch {
                    start: i,
                    end: i + 14,
                    kind: MatchKind::Ic,
                });
                i += 14;
                continue;
            }
        }

        // US SSN: 123-45-6789
        if i + 11 <= len
            && bytes[i..i + 3].iter().all(|b| b.is_ascii_digit())
            && bytes[i + 3] == b'-'
            && bytes[i + 4..i + 6].iter().all(|b| b.is_ascii_digit())
            && bytes[i + 6] == b'-'
            && bytes[i + 7..i + 11].iter().all(|b| b.is_ascii_digit())
            && is_word_boundary_after(bytes, i + 11)
        {
            matches.push(SpanMatch {
                start: i,
                end: i + 11,
                kind: MatchKind::Ic,
            });
            i += 11;
            continue;
        }

        // Singapore NRIC/FIN: S1234567A
        if i + 9 <= len
            && matches!(bytes[i].to_ascii_uppercase(), b'S' | b'T' | b'F' | b'G' | b'M')
            && bytes[i + 1..i + 8].iter().all(|b| b.is_ascii_digit())
            && bytes[i + 8].is_ascii_alphabetic()
            && is_word_boundary_after(bytes, i + 9)
        {
            matches.push(SpanMatch {
                start: i,
                end: i + 9,
                kind: MatchKind::Ic,
            });
            i += 9;
            continue;
        }

        // Compact 12-digit MyKad when not starting with 0 (to avoid phone numbers like 011...)
        if i + 12 <= len
            && bytes[i] != b'0'
            && bytes[i..i + 12].iter().all(|b| b.is_ascii_digit())
            && is_word_boundary_after(bytes, i + 12)
            && is_valid_mykad_digits(&text[i..i + 12])
        {
            let before_slice = &text[..i].to_ascii_lowercase();
            let has_ic_hint = before_slice.ends_with("ic ")
                || before_slice.ends_with("ic: ")
                || before_slice.ends_with("ic:")
                || before_slice.ends_with("nric ")
                || before_slice.ends_with("nric: ")
                || before_slice.ends_with("mykad ")
                || before_slice.ends_with("id ")
                || before_slice.ends_with("id: ");
            if has_ic_hint {
                matches.push(SpanMatch {
                    start: i,
                    end: i + 12,
                    kind: MatchKind::Ic,
                });
                i += 12;
                continue;
            }
        }

        i += 1;
    }

    matches
}

fn find_card_and_bank_matches(text: &str) -> Vec<SpanMatch> {
    let bytes = text.as_bytes();
    let len = bytes.len();
    let mut matches = Vec::new();
    let mut i = 0;

    while i < len {
        if !bytes[i].is_ascii_digit() || !is_word_boundary_before(bytes, i) {
            i += 1;
            continue;
        }

        // Skip phone-like prefixes starting with +
        if i > 0 && bytes[i - 1] == b'+' {
            i += 1;
            continue;
        }

        let start = i;
        let mut digits = 0usize;
        let mut end = i;
        while end < len {
            let b = bytes[end];
            if b.is_ascii_digit() {
                digits += 1;
                end += 1;
            } else if (b == b' ' || b == b'-')
                && end + 1 < len
                && bytes[end + 1].is_ascii_digit()
            {
                end += 1;
            } else {
                break;
            }
        }

        if is_word_boundary_after(bytes, end) {
            if (13..=19).contains(&digits) {
                matches.push(SpanMatch {
                    start,
                    end,
                    kind: MatchKind::Card,
                });
                i = end;
                continue;
            } else if (10..=12).contains(&digits) {
                let context_start = start.saturating_sub(28);
                let context = text[context_start..start].to_ascii_lowercase();
                let bank_hint = ["acct", "account", "bank", "maybank", "cimb", "rhb", "public bank", "card", "iban"]
                    .iter()
                    .any(|kw| context.contains(kw));
                if bank_hint {
                    matches.push(SpanMatch {
                        start,
                        end,
                        kind: MatchKind::Card,
                    });
                    i = end;
                    continue;
                }
            }
        }

        i = end.max(i + 1);
    }

    matches
}

fn find_phone_matches(text: &str) -> Vec<SpanMatch> {
    let bytes = text.as_bytes();
    let len = bytes.len();
    let mut matches = Vec::new();
    let mut i = 0;

    while i < len {
        let starts_phone = bytes[i] == b'+'
            || bytes[i] == b'('
            || (bytes[i].is_ascii_digit() && is_word_boundary_before(bytes, i));
        if !starts_phone {
            i += 1;
            continue;
        }
        if (bytes[i] == b'+' || bytes[i] == b'(') && i > 0 && bytes[i - 1].is_ascii_alphanumeric() {
            i += 1;
            continue;
        }

        let start = i;
        let has_plus = bytes[i] == b'+';
        let mut digits = 0usize;
        let mut separators = 0usize;
        let mut end = i;

        if has_plus {
            end += 1;
        }

        while end < len {
            let b = bytes[end];
            if b.is_ascii_digit() {
                digits += 1;
                end += 1;
            } else if matches!(b, b' ' | b'-' | b'(' | b')') {
                if b == b'-' || b == b' ' {
                    separators += 1;
                }
                if end + 1 < len
                    && (bytes[end + 1].is_ascii_digit() || bytes[end + 1] == b'(' || bytes[end + 1] == b' ')
                {
                    end += 1;
                } else {
                    break;
                }
            } else {
                break;
            }
        }

        while end > start && matches!(bytes[end - 1], b' ' | b'-' | b'(') {
            end -= 1;
        }

        let slice = &text[start..end];
        let looks_like_iso_date = slice.len() == 10
            && bytes.get(start + 4) == Some(&b'-')
            && bytes.get(start + 7) == Some(&b'-');

        let valid_phone = if looks_like_iso_date || !is_word_boundary_after(bytes, end) {
            false
        } else if has_plus {
            (9..=15).contains(&digits)
        } else if (slice.starts_with('0') && (9..=12).contains(&digits))
            || (slice.starts_with('(') && (10..=11).contains(&digits))
        {
            true
        } else {
            digits == 10 && separators >= 2
        };

        if valid_phone {
            matches.push(SpanMatch {
                start,
                end,
                kind: MatchKind::Phone,
            });
            i = end;
            continue;
        }

        i += 1;
    }

    matches
}

fn find_email_matches(text: &str) -> Vec<SpanMatch> {
    let bytes = text.as_bytes();
    let len = bytes.len();
    let mut matches = Vec::new();
    let mut i = 0;

    while i < len {
        if bytes[i] == b'@' && i > 0 && i + 3 < len {
            let mut start = i;
            while start > 0
                && (bytes[start - 1].is_ascii_alphanumeric()
                    || matches!(bytes[start - 1], b'.' | b'_' | b'%' | b'+' | b'-'))
            {
                start -= 1;
            }
            let mut end = i + 1;
            let mut has_dot = false;
            while end < len
                && (bytes[end].is_ascii_alphanumeric() || matches!(bytes[end], b'.' | b'-'))
            {
                if bytes[end] == b'.' {
                    has_dot = true;
                }
                end += 1;
            }
            while end > i + 1 && bytes[end - 1] == b'.' {
                end -= 1;
            }
            let domain_part = &text[i + 1..end];
            let valid_tld = domain_part
                .rsplit('.')
                .next()
                .map(|tld| tld.len() >= 2 && tld.bytes().all(|b| b.is_ascii_alphabetic()))
                .unwrap_or(false);
            if start < i && has_dot && valid_tld {
                matches.push(SpanMatch {
                    start,
                    end,
                    kind: MatchKind::Email,
                });
                i = end;
                continue;
            }
        }
        i += 1;
    }

    matches
}

pub fn redact_sensitive_text(input: &str, options: &RedactionOptions) -> RedactionResult {
    let mut candidates = Vec::new();
    if options.hide_email {
        candidates.extend(find_email_matches(input));
    }
    if options.hide_ic {
        candidates.extend(find_ic_matches(input));
    }
    if options.hide_bank_card {
        candidates.extend(find_card_and_bank_matches(input));
    }
    if options.hide_phone {
        candidates.extend(find_phone_matches(input));
    }

    // Sort by start position, preferring Email > IC > Card > Phone and longer spans
    candidates.sort_by(|a, b| {
        a.start
            .cmp(&b.start)
            .then_with(|| {
                let prio = |k: MatchKind| match k {
                    MatchKind::Email => 0,
                    MatchKind::Ic => 1,
                    MatchKind::Card => 2,
                    MatchKind::Phone => 3,
                };
                prio(a.kind).cmp(&prio(b.kind))
            })
            .then_with(|| b.end.cmp(&a.end))
    });

    let mut chosen: Vec<SpanMatch> = Vec::new();
    let mut last_end = 0usize;
    for m in candidates {
        if m.start >= last_end {
            last_end = m.end;
            chosen.push(m);
        }
    }

    let mut output = String::with_capacity(input.len());
    let mut cursor = 0usize;
    let mut ic_count = 0usize;
    let mut phone_count = 0usize;
    let mut bank_card_count = 0usize;
    let mut email_count = 0usize;

    for m in &chosen {
        output.push_str(&input[cursor..m.start]);
        match m.kind {
            MatchKind::Email => {
                output.push_str("[EMAIL HIDDEN]");
                email_count += 1;
            }
            MatchKind::Ic => {
                output.push_str("[IC HIDDEN]");
                ic_count += 1;
            }
            MatchKind::Card => {
                output.push_str("[CARD HIDDEN]");
                bank_card_count += 1;
            }
            MatchKind::Phone => {
                output.push_str("[PHONE HIDDEN]");
                phone_count += 1;
            }
        }
        cursor = m.end;
    }
    output.push_str(&input[cursor..]);

    RedactionResult {
        redacted_text: output,
        hidden_count: chosen.len(),
        ic_count,
        phone_count,
        bank_card_count,
        email_count,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hides_ic_phone_and_card_numbers() {
        let sample = "My IC is 950123-14-5678, call +60 12-345 6789, card 4532-1234-5678-9012.";
        let res = redact_sensitive_text(sample, &RedactionOptions::default());
        assert_eq!(res.ic_count, 1);
        assert_eq!(res.phone_count, 1);
        assert_eq!(res.bank_card_count, 1);
        assert_eq!(res.hidden_count, 3);
        assert!(res.redacted_text.contains("[IC HIDDEN]"));
        assert!(res.redacted_text.contains("[PHONE HIDDEN]"));
        assert!(res.redacted_text.contains("[CARD HIDDEN]"));
        assert!(!res.redacted_text.contains("950123"));
        assert!(!res.redacted_text.contains("4532"));
    }

    #[test]
    fn respects_category_toggles() {
        let sample = "IC 950123-14-5678 and phone 012-3456789 on 2026-12-31";
        let res = redact_sensitive_text(
            sample,
            &RedactionOptions {
                hide_ic: true,
                hide_phone: false,
                hide_bank_card: false,
                hide_email: false,
            },
        );
        assert_eq!(res.ic_count, 1);
        assert_eq!(res.phone_count, 0);
        assert!(res.redacted_text.contains("012-3456789"));
        assert!(res.redacted_text.contains("2026-12-31"));
    }

    #[test]
    fn hides_email_addresses_when_enabled() {
        let sample = "Send receipt to alex.tan@example.com before Friday.";
        let res = redact_sensitive_text(sample, &RedactionOptions::default());
        assert_eq!(res.email_count, 1);
        assert!(res.redacted_text.contains("[EMAIL HIDDEN]"));
        assert!(!res.redacted_text.contains("alex.tan"));
    }

    #[test]
    fn hides_labeled_bank_account_numbers() {
        let sample = "Please transfer to Maybank account 114209876543 today.";
        let res = redact_sensitive_text(sample, &RedactionOptions::default());
        assert_eq!(res.bank_card_count, 1);
        assert!(res.redacted_text.contains("[CARD HIDDEN]"));
    }
}
