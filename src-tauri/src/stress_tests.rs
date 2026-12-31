//! Phase 6A Stress, Concurrency, Adversarial Boundary & Performance Tests.

use crate::db::{
    delete_history_item, init_db, insert_history, list_checklist, list_history, set_checklist_item,
    set_setting,
};
use crate::modules::files::{inspect_file_bytes, verify_hash_bytes};
use crate::modules::headers::analyze_headers;
use crate::modules::links::analyze_link;
use crate::modules::messages::analyze_message;
use crate::modules::metadata::{inspect_photo_metadata, strip_photo_metadata};
use crate::modules::passwords::{generate_password_local, PasswordOptions};
use crate::modules::redactor::{redact_sensitive_text, RedactionOptions};
use crate::modules::terms::scan_terms_text;
use rusqlite::Connection;
use std::collections::HashSet;
use std::io::{Cursor, Write};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Instant;
use zip::write::SimpleFileOptions;

#[test]
fn stress_sqlite_concurrent_burst_no_deadlocks_or_corruption() {
    let conn = Connection::open_in_memory().expect("in-memory sqlite");
    init_db(&conn).expect("schema init");
    let shared = Arc::new(Mutex::new(conn));

    let start = Instant::now();
    let mut handles = Vec::new();
    for worker in 0..8usize {
        let db = Arc::clone(&shared);
        handles.push(thread::spawn(move || {
            for i in 0..50usize {
                let guard = db.lock().expect("mutex lock");
                let id = insert_history(
                    &guard,
                    if i % 2 == 0 { "links" } else { "files" },
                    &format!("worker-{}-item-{}-🔒.example", worker, i),
                    "High-volume concurrent burst check",
                    if i % 3 == 0 { "suspicious" } else { "safe" },
                )
                .expect("insert history");
                if i % 5 == 0 {
                    delete_history_item(&guard, id).expect("delete single item");
                }
                if i % 10 == 0 {
                    set_checklist_item(&guard, "email_2fa", i % 20 == 0).expect("toggle checklist");
                    set_setting(&guard, "theme", if i % 20 == 0 { "dark" } else { "light" })
                        .expect("set setting");
                }
                let _ = list_history(&guard, 50).expect("list history");
            }
        }));
    }

    for h in handles {
        h.join().expect("worker thread completed cleanly");
    }

    let elapsed = start.elapsed();
    let guard = shared.lock().expect("final lock");
    let all = list_history(&guard, 1000).expect("final list");
    // 8 workers * 50 inserts = 400 inserts; every 5th deleted (8 * 10 = 80) => 320 left
    assert_eq!(all.len(), 320);
    assert_eq!(list_checklist(&guard).expect("checklist intact").len(), 14);
    assert!(
        elapsed.as_millis() < 2500,
        "Concurrent SQLite burst took too long: {:?}",
        elapsed
    );
}

#[test]
fn stress_apk_zip_bomb_is_bounded_by_manifest_cap() {
    // Build a compressed APK whose AndroidManifest.xml expands to 10 MB of zeros + 1 permission
    // Must stay bounded by MAX_MANIFEST_BYTES (4 MB) without OOM or slow decompression
    let mut payload = vec![0u8; 10 * 1024 * 1024];
    let perm = b"android.permission.READ_SMS\0";
    payload[..perm.len()].copy_from_slice(perm);

    let mut cursor = Cursor::new(Vec::new());
    {
        let mut writer = zip::ZipWriter::new(&mut cursor);
        let opts = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
        writer.start_file("AndroidManifest.xml", opts).unwrap();
        writer.write_all(&payload).unwrap();
        writer.start_file("classes.dex", opts).unwrap();
        writer.write_all(b"dex\n035\0").unwrap();
        writer.finish().unwrap();
    }
    let apk_bytes = cursor.into_inner();
    // Highly compressed zip bomb payload (< 100 KB compressed -> 10 MB uncompressed)
    assert!(apk_bytes.len() < 100 * 1024);

    let start = Instant::now();
    let res = inspect_file_bytes("bomb.apk", &apk_bytes).expect("bounded apk inspection");
    let elapsed = start.elapsed();

    assert!(res.is_apk);
    assert!(res.permissions.iter().any(|p| p.short_name == "READ_SMS"));
    assert!(
        elapsed.as_millis() < 500,
        "Bounded APK scan should remain fast, took {:?}",
        elapsed
    );
}

#[test]
fn stress_corrupted_truncated_binaries_never_panic() {
    let samples: &[(&str, &[u8])] = &[
        ("corrupt.jpg", &[0xFF, 0xD8, 0xFF, 0xE1, 0xFF, 0xFF, 0x00]),
        ("trunc.png", &[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]),
        ("bad.apk", &[0x50, 0x4B, 0x03, 0x04, 0xFF, 0xFF, 0x00, 0x01]),
        ("tiny.pdf", b"%PDF-1.7\x00\xFF"),
        ("zeros.bin", &[0u8; 64]),
    ];

    for (name, bytes) in samples {
        let _ = inspect_file_bytes(name, bytes);
        let _ = verify_hash_bytes(bytes, "invalid");
        let _ = inspect_photo_metadata(name, bytes);
        let _ = strip_photo_metadata(name, bytes, true, true);
    }
}

#[test]
fn perf_large_adversarial_text_and_url_inputs_linear_time() {
    // 1. 500 tracking params on a huge URL
    let mut huge_url = String::from("https://shop.example.com/product?");
    for i in 0..500 {
        huge_url.push_str(&format!("utm_tag_{}=val{}&", i, i));
    }
    huge_url.push_str("keep=1");
    let t0 = Instant::now();
    let link_res = analyze_link(&huge_url).expect("huge url");
    assert_eq!(link_res.removed_params.len(), 500);
    assert_eq!(link_res.cleaned_url, "https://shop.example.com/product?keep=1");
    assert!(t0.elapsed().as_millis() < 200);

    // 2. 50 KB folded email headers
    let mut huge_headers = String::from("From: billing@example.com\nReply-To: evil@scam.top\n");
    for i in 0..800 {
        huge_headers.push_str(&format!("X-Noise-{}: {}\n  folded-continuation\n", i, "a".repeat(32)));
    }
    huge_headers.push_str("Authentication-Results: spf=pass; dkim=pass; dmarc=pass\n");
    let t1 = Instant::now();
    let hdr_res = analyze_headers(&huge_headers).expect("huge headers");
    assert!(hdr_res.reply_to_mismatch);
    assert!(t1.elapsed().as_millis() < 200);

    // 3. 100 KB Terms policy
    let mut huge_terms = "We respect your privacy and provide normal services. ".repeat(1800);
    huge_terms.push_str(" By continuing you agree to binding arbitration and auto-renew billing.");
    let t2 = Instant::now();
    let terms_res = scan_terms_text(&huge_terms).expect("huge terms");
    assert!(terms_res.alert_count >= 1);
    assert!(terms_res.note_count >= 1);
    assert!(t2.elapsed().as_millis() < 200);

    // 4. 100 KB redactor stress (300 mixed sensitive items -> zero ReDoS)
    let block = "IC 950123-14-5678 phone +60 12-345 6789 email user@example.com card 4532-1234-5678-9012. ";
    let huge_redact = block.repeat(300);
    let t3 = Instant::now();
    let red_res = redact_sensitive_text(&huge_redact, &RedactionOptions::default());
    assert_eq!(red_res.ic_count, 300);
    assert_eq!(red_res.phone_count, 300);
    assert_eq!(red_res.email_count, 300);
    assert_eq!(red_res.bank_card_count, 300);
    assert!(t3.elapsed().as_millis() < 250);

    // 5. Large message with embedded links and unicode
    let huge_msg = format!(
        "{} URGENT share OTP at https://paypa1-verify.co/login 🚨\u{202E}rtl",
        "Normal chat text. ".repeat(1000)
    );
    let t4 = Instant::now();
    let msg_res = analyze_message(&huge_msg).expect("huge message");
    assert_eq!(msg_res.verdict, "suspicious");
    assert!(t4.elapsed().as_millis() < 200);
}

#[test]
fn stress_csprng_password_uniqueness_and_throughput() {
    let start = Instant::now();
    let mut seen = HashSet::with_capacity(500);
    let opts = PasswordOptions::default();

    for _ in 0..500 {
        let pwd = generate_password_local(&opts);
        assert_eq!(pwd.value.len(), 16);
        assert!(seen.insert(pwd.value), "CSPRNG produced a duplicate password");
    }

    let phrase_opts = PasswordOptions {
        mode: "passphrase".to_string(),
        word_count: 5,
        ..Default::default()
    };
    let mut seen_phrases = HashSet::with_capacity(200);
    for _ in 0..200 {
        let p = generate_password_local(&phrase_opts);
        assert!(seen_phrases.insert(p.value));
    }

    assert!(
        start.elapsed().as_millis() < 500,
        "700 CSPRNG generations took too long: {:?}",
        start.elapsed()
    );
}
