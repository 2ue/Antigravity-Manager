use crate::models::ImportAccountEntry;
use serde_json::Value;
use std::collections::HashSet;

pub fn parse_account_input(format: &str, content: &str) -> Result<Vec<ImportAccountEntry>, String> {
    if content.trim().is_empty() || content.len() > 2 * 1024 * 1024 {
        return Err("Account input must contain 1 byte to 2 MiB".into());
    }
    let mut tokens = Vec::new();
    match format {
        "json" => {
            let value: Value =
                serde_json::from_str(content).map_err(|_| "Invalid account JSON".to_string())?;
            collect_tokens(&value, 0, &mut tokens)?;
        }
        "text" => {
            for line in content.lines().map(str::trim) {
                if line.is_empty() || line.starts_with('#') {
                    continue;
                }
                let token = line.strip_prefix("refresh_token=").unwrap_or(line).trim();
                tokens.push(token.to_string());
            }
        }
        _ => return Err("Account format must be json or text".into()),
    }
    let mut seen = HashSet::new();
    let mut entries = Vec::new();
    for token in tokens {
        let token = token.trim();
        let tail = token
            .strip_prefix("1//")
            .ok_or("Invalid Google refresh token")?;
        if !(20..=500).contains(&tail.len())
            || !tail
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-')
        {
            return Err("Invalid Google refresh token".into());
        }
        if seen.insert(token.to_string()) {
            entries.push(ImportAccountEntry {
                email: None,
                refresh_token: token.to_string(),
            });
        }
    }
    if entries.is_empty() || entries.len() > 100 {
        return Err("Import requires 1 to 100 distinct accounts".into());
    }
    Ok(entries)
}

fn collect_tokens(value: &Value, depth: usize, tokens: &mut Vec<String>) -> Result<(), String> {
    if depth > 12 {
        return Err("Account JSON is too deeply nested".into());
    }
    match value {
        Value::Object(map) => {
            for (key, child) in map {
                if key == "refresh_token" || key == "refreshToken" {
                    tokens.push(
                        child
                            .as_str()
                            .ok_or("refresh_token must be a string")?
                            .to_string(),
                    );
                } else {
                    collect_tokens(child, depth + 1, tokens)?;
                }
            }
        }
        Value::Array(array) => {
            for child in array {
                collect_tokens(child, depth + 1, tokens)?;
            }
        }
        _ => {}
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn json_and_text_normalize_and_deduplicate() {
        let rt = format!("1//{}", "a".repeat(30));
        let input = serde_json::json!({"accounts": [{"token": {"refresh_token": rt}}, {"refreshToken": rt}]}).to_string();
        let entries = parse_account_input("json", &input).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].refresh_token, rt);
        assert_eq!(
            parse_account_input("text", &format!("# comment\r\n{rt}\nrefresh_token={rt}"))
                .unwrap()
                .len(),
            1
        );
    }

    #[test]
    fn rejects_malformed_or_empty_credentials() {
        for input in ["{}", "{broken", r#"{"refresh_token":123}"#] {
            assert!(parse_account_input("json", input).is_err());
        }
        for input in ["ya29.access", "1//short", ""] {
            assert!(parse_account_input("text", input).is_err());
        }
    }
}
