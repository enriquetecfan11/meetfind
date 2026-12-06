/// Embedded default templates using compile-time inclusion
///
/// These templates are bundled into the binary and serve as fallbacks
/// when custom templates are not available.

/// Daily standup template for engineering/product teams
pub const DAILY_STANDUP: &str = include_str!("../../../templates/daily_standup.json");

/// Standard meeting notes template
pub const STANDARD_MEETING: &str = include_str!("../../../templates/standard_meeting.json");

/// Spanish versions of the embedded templates (same ids, translated titles and instructions)
pub const DAILY_STANDUP_ES: &str = include_str!("../../../templates/es/daily_standup.json");
pub const STANDARD_MEETING_ES: &str = include_str!("../../../templates/es/standard_meeting.json");

/// Get the embedded template for `id` in `locale` (currently only "es"), if one exists
pub fn get_builtin_template_localized(id: &str, locale: &str) -> Option<&'static str> {
    match (locale, id) {
        ("es", "daily_standup") => Some(DAILY_STANDUP_ES),
        ("es", "standard_meeting") => Some(STANDARD_MEETING_ES),
        _ => None,
    }
}

/// Registry of all built-in templates
///
/// Maps template identifiers to their embedded JSON content
pub fn get_builtin_templates() -> Vec<(&'static str, &'static str)> {
    vec![
        ("daily_standup", DAILY_STANDUP),
        ("standard_meeting", STANDARD_MEETING),
    ]
}

/// Get a built-in template by identifier
///
/// # Arguments
/// * `id` - Template identifier (e.g., "daily_standup", "standard_meeting")
///
/// # Returns
/// The template JSON content if found, None otherwise
pub fn get_builtin_template(id: &str) -> Option<&'static str> {
    match id {
        "daily_standup" => Some(DAILY_STANDUP),
        "standard_meeting" => Some(STANDARD_MEETING),
        _ => None,
    }
}

/// List all built-in template identifiers
pub fn list_builtin_template_ids() -> Vec<&'static str> {
    vec!["daily_standup", "standard_meeting"]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_localized_builtin_templates_valid_and_match_english_structure() {
        for id in list_builtin_template_ids() {
            let es: serde_json::Value =
                serde_json::from_str(get_builtin_template_localized(id, "es").unwrap()).unwrap();
            let en: serde_json::Value =
                serde_json::from_str(get_builtin_template(id).unwrap()).unwrap();
            let es_sections = es["sections"].as_array().unwrap();
            let en_sections = en["sections"].as_array().unwrap();
            assert_eq!(es_sections.len(), en_sections.len(), "section count differs for {id}");
            for (e, n) in es_sections.iter().zip(en_sections) {
                assert_eq!(e["format"], n["format"], "format differs in {id}");
            }
        }
    }

    #[test]
    fn test_builtin_templates_valid_json() {
        for (id, content) in get_builtin_templates() {
            let result = serde_json::from_str::<serde_json::Value>(content);
            assert!(
                result.is_ok(),
                "Built-in template '{}' contains invalid JSON: {:?}",
                id,
                result.err()
            );
        }
    }

    #[test]
    fn test_get_builtin_template() {
        assert!(get_builtin_template("daily_standup").is_some());
        assert!(get_builtin_template("standard_meeting").is_some());
        assert!(get_builtin_template("nonexistent").is_none());
    }
}
