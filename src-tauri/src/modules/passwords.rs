use rand::rngs::OsRng;
use rand::seq::SliceRandom;
use rand::Rng;
use serde::{Deserialize, Serialize};
use sha1::{Digest, Sha1};
use std::time::Duration;

const LOWER_FULL: &str = "abcdefghijklmnopqrstuvwxyz";
const LOWER_CLEAR: &str = "abcdefghijkmnopqrstuvwxyz";
const UPPER_FULL: &str = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const UPPER_CLEAR: &str = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS_FULL: &str = "0123456789";
const DIGITS_CLEAR: &str = "23456789";
const SYMBOLS: &str = "!@#$%^&*-_=+?";

const PASSPHRASE_WORDS: &[&str] = &[
    "amber", "anchor", "apple", "apron", "arbor", "atlas", "autumn", "badge",
    "bamboo", "banyan", "basket", "beacon", "berry", "birch", "bison", "breeze",
    "bridge", "brook", "cabin", "cactus", "canyon", "cedar", "chalk", "cider",
    "citrus", "cliff", "cloud", "clover", "cobalt", "comet", "compass", "copper",
    "coral", "cotton", "crane", "creek", "crest", "cypress", "daisy", "delta",
    "dewdrop", "dolphin", "drift", "ember", "falcon", "feather", "fennel", "fern",
    "field", "finch", "fjord", "flint", "forest", "fossil", "garden", "garnet",
    "glacier", "glade", "granite", "grove", "harbor", "hazel", "heron", "hilltop",
    "hollow", "honey", "horizon", "indigo", "island", "ivory", "jasper", "juniper",
    "kayak", "kettle", "lagoon", "lantern", "laurel", "lemon", "lichen", "linden",
    "lotus", "magnet", "mango", "maple", "marble", "meadow", "melon", "mint",
    "misty", "monarch", "moss", "nectar", "nutmeg", "oasis", "ocean", "olive",
    "onyx", "orchid", "osprey", "otter", "paddle", "palm", "pebble", "pelican",
    "pepper", "petal", "pine", "planet", "plover", "plum", "pocket", "poplar",
    "prairie", "prism", "quartz", "quill", "rain", "raven", "redwood", "reef",
    "ridge", "ripple", "river", "robin", "saffron", "sage", "salmon", "sandbar",
    "sapling", "sequoia", "shadow", "shell", "shield", "shore", "silver", "slate",
    "sparrow", "spruce", "starling", "stone", "stream", "summit", "sunbeam", "sunset",
    "thistle", "timber", "topaz", "trail", "tulip", "valley", "velvet", "walnut",
    "willow", "window", "winter", "wren",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PasswordOptions {
    pub mode: String, // "random" | "passphrase"
    pub length: usize,
    pub word_count: usize,
    pub include_upper: bool,
    pub include_lower: bool,
    pub include_numbers: bool,
    pub include_symbols: bool,
    pub avoid_lookalikes: bool,
    pub separator: String,
    pub add_number_suffix: bool,
}

impl Default for PasswordOptions {
    fn default() -> Self {
        Self {
            mode: "random".to_string(),
            length: 16,
            word_count: 4,
            include_upper: true,
            include_lower: true,
            include_numbers: true,
            include_symbols: true,
            avoid_lookalikes: true,
            separator: "-".to_string(),
            add_number_suffix: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneratedPassword {
    pub value: String,
    pub entropy_bits: u32,
    pub strength: String, // "weak" | "fair" | "strong" | "very_strong"
    pub strength_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BreachCheckResult {
    pub breached: bool,
    pub count: u64,
    pub prefix_sent: String,
    pub verdict: String,
    pub summary: String,
}

fn classify_entropy(bits: u32) -> (&'static str, &'static str) {
    if bits >= 85 {
        ("very_strong", "Very strong")
    } else if bits >= 60 {
        ("strong", "Strong")
    } else if bits >= 40 {
        ("fair", "Fair")
    } else {
        ("weak", "Weak")
    }
}

/// Local-only CSPRNG password and passphrase generator using OS randomness.
pub fn generate_password_local(opts: &PasswordOptions) -> GeneratedPassword {
    let mut rng = OsRng;

    if opts.mode == "passphrase" {
        let count = opts.word_count.clamp(3, 6);
        let sep = if opts.separator.is_empty() {
            "-"
        } else {
            opts.separator.as_str()
        };

        let mut parts: Vec<String> = Vec::with_capacity(count);
        for _ in 0..count {
            let idx = rng.gen_range(0..PASSPHRASE_WORDS.len());
            parts.push(PASSPHRASE_WORDS[idx].to_string());
        }
        if opts.add_number_suffix {
            let num: u16 = rng.gen_range(10..=99);
            parts.push(num.to_string());
        }
        let value = parts.join(sep);

        let word_bits = (PASSPHRASE_WORDS.len() as f64).log2() * (count as f64);
        let extra_bits = if opts.add_number_suffix { 6.5 } else { 0.0 };
        let entropy_bits = (word_bits + extra_bits).round() as u32;
        let (strength, strength_label) = classify_entropy(entropy_bits);

        return GeneratedPassword {
            value,
            entropy_bits,
            strength: strength.to_string(),
            strength_label: strength_label.to_string(),
        };
    }

    let length = opts.length.clamp(8, 32);
    let mut pools: Vec<&str> = Vec::new();
    if opts.include_lower {
        pools.push(if opts.avoid_lookalikes { LOWER_CLEAR } else { LOWER_FULL });
    }
    if opts.include_upper {
        pools.push(if opts.avoid_lookalikes { UPPER_CLEAR } else { UPPER_FULL });
    }
    if opts.include_numbers {
        pools.push(if opts.avoid_lookalikes { DIGITS_CLEAR } else { DIGITS_FULL });
    }
    if opts.include_symbols {
        pools.push(SYMBOLS);
    }
    if pools.is_empty() {
        pools.push(LOWER_CLEAR);
        pools.push(DIGITS_CLEAR);
    }

    let combined: Vec<char> = pools.iter().flat_map(|s| s.chars()).collect();
    let mut chars: Vec<char> = Vec::with_capacity(length);

    // Guarantee at least one character from each enabled pool
    for pool in &pools {
        let pool_chars: Vec<char> = pool.chars().collect();
        if let Some(&c) = pool_chars.choose(&mut rng) {
            chars.push(c);
        }
    }
    while chars.len() < length {
        if let Some(&c) = combined.choose(&mut rng) {
            chars.push(c);
        }
    }
    chars.truncate(length);
    chars.shuffle(&mut rng);

    let entropy_bits = ((combined.len() as f64).log2() * (length as f64)).round() as u32;
    let (strength, strength_label) = classify_entropy(entropy_bits);

    GeneratedPassword {
        value: chars.into_iter().collect(),
        entropy_bits,
        strength: strength.to_string(),
        strength_label: strength_label.to_string(),
    }
}

/// Splits a password's uppercase SHA-1 hash into its 5-char k-anonymity prefix and 35-char suffix.
pub fn sha1_kanon_parts(password: &str) -> (String, String) {
    let mut hasher = Sha1::new();
    hasher.update(password.as_bytes());
    let full = hex::encode_upper(hasher.finalize());
    (full[..5].to_string(), full[5..].to_string())
}

/// Parses a Have I Been Pwned range API response locally to find any exact suffix match.
pub fn parse_hibp_range_body(body: &str, suffix: &str) -> u64 {
    let target = suffix.trim().to_ascii_uppercase();
    for line in body.lines() {
        if let Some((cand_suffix, count_str)) = line.trim().split_once(':') {
            if cand_suffix.eq_ignore_ascii_case(&target) {
                return count_str.trim().parse::<u64>().unwrap_or(0);
            }
        }
    }
    0
}

/// Opt-in online k-anonymity check. Only the first 5 hex characters of the SHA-1 hash ever leave the phone.
pub async fn check_password_breach_online(password: &str) -> Result<BreachCheckResult, String> {
    if password.is_empty() {
        return Err("Enter a password to check first.".to_string());
    }

    let (prefix, suffix) = sha1_kanon_parts(password);
    if prefix.len() != 5 || !prefix.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err("Could not prepare k-anonymity prefix.".to_string());
    }
    let url = format!("https://api.pwnedpasswords.com/range/{}", prefix);

    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(10))
        .user_agent("PocketGuard/0.1 (local-first Android security toolbox)")
        .build()
        .map_err(|_| "Could not prepare secure network client.".to_string())?;

    let resp = client
        .get(&url)
        .header("Add-Padding", "true")
        .send()
        .await
        .map_err(|_| "Could not reach the breach check service. Check your internet connection.".to_string())?;

    if !resp.status().is_success() {
        return Err(format!(
            "Breach check service returned status {}. Try again later.",
            resp.status().as_u16()
        ));
    }

    let body = resp
        .text()
        .await
        .map_err(|_| "Could not read response from breach check service.".to_string())?;

    let count = parse_hibp_range_body(&body, &suffix);
    let breached = count > 0;
    let verdict = if breached { "suspicious" } else { "safe" };
    let summary = if breached {
        format!(
            "Found in {} public data {}. Change this password right away and do not reuse it.",
            count,
            if count == 1 { "leak" } else { "leaks" }
        )
    } else {
        "Not found in known public password leaks. Keep using unique passwords for every account.".to_string()
    };

    Ok(BreachCheckResult {
        breached,
        count,
        prefix_sent: prefix,
        verdict: verdict.to_string(),
        summary,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_random_password_with_requested_charsets_and_no_lookalikes() {
        let opts = PasswordOptions {
            mode: "random".to_string(),
            length: 20,
            include_upper: true,
            include_lower: true,
            include_numbers: true,
            include_symbols: true,
            avoid_lookalikes: true,
            ..Default::default()
        };
        let pwd = generate_password_local(&opts);
        assert_eq!(pwd.value.len(), 20);
        assert!(pwd.value.chars().any(|c| c.is_ascii_uppercase()));
        assert!(pwd.value.chars().any(|c| c.is_ascii_lowercase()));
        assert!(pwd.value.chars().any(|c| c.is_ascii_digit()));
        assert!(pwd.value.chars().any(|c| SYMBOLS.contains(c)));
        assert!(!pwd.value.chars().any(|c| matches!(c, '0' | 'O' | '1' | 'l' | 'I')));
        assert!(pwd.entropy_bits >= 85);
        assert_eq!(pwd.strength, "very_strong");
    }

    #[test]
    fn generates_passphrase_with_word_count_and_separator() {
        let opts = PasswordOptions {
            mode: "passphrase".to_string(),
            word_count: 4,
            separator: "-".to_string(),
            add_number_suffix: true,
            ..Default::default()
        };
        let pwd = generate_password_local(&opts);
        let parts: Vec<&str> = pwd.value.split('-').collect();
        assert_eq!(parts.len(), 5);
        assert!(parts[4].chars().all(|c| c.is_ascii_digit()));
    }

    #[test]
    fn computes_exact_sha1_kanon_parts_and_parses_hibp_body() {
        // Known SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
        let (prefix, suffix) = sha1_kanon_parts("password");
        assert_eq!(prefix, "5BAA6");
        assert_eq!(suffix, "1E4C9B93F3F0682250B6CF8331B7EE68FD8");

        let mock_body = "\
0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n\
1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\n\
FFFFF45C4D1DEF81644B54AB7F969B88D65:0\r\n";

        assert_eq!(parse_hibp_range_body(mock_body, &suffix), 9545824);
        assert_eq!(parse_hibp_range_body(mock_body, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"), 0);
    }
}
