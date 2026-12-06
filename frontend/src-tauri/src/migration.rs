//! One-time migration of user data from the legacy Meetily locations.
//!
//! Meet Find uses a different Tauri identifier (and therefore a different
//! application data directory) than the project it is based on. On startup,
//! if the new location does not exist yet, data from the old location is
//! copied over. The old directories are never modified or deleted.
//!
//! Large model files are hard-linked when possible (falling back to a copy)
//! so they are not duplicated on disk; every other file is copied, because
//! files such as the SQLite database are written to and must not be shared.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, Runtime};

const LEGACY_IDENTIFIER: &str = "com.meetily.ai";
const LEGACY_CONFIG_DIR: &str = "meetily";
const LEGACY_DATA_DIR: &str = "Meetily";

/// Directory name whose contents are large, read-only and safe to hard-link.
const MODELS_DIR: &str = "models";

fn dir_is_missing_or_empty(path: &Path) -> bool {
    match fs::read_dir(path) {
        Ok(mut entries) => entries.next().is_none(),
        Err(_) => !path.exists(),
    }
}

fn link_or_copy(from: &Path, to: &Path) -> io::Result<()> {
    if fs::hard_link(from, to).is_ok() {
        return Ok(());
    }
    fs::copy(from, to).map(|_| ())
}

fn copy_tree(from: &Path, to: &Path, link_files: bool) -> io::Result<()> {
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let source = entry.path();
        let target = to.join(entry.file_name());
        let file_type = entry.file_type()?;
        if file_type.is_dir() {
            let link_children = link_files || entry.file_name() == MODELS_DIR;
            copy_tree(&source, &target, link_children)?;
        } else if file_type.is_file() {
            if link_files {
                link_or_copy(&source, &target)?;
            } else {
                fs::copy(&source, &target)?;
            }
        }
    }
    Ok(())
}

/// Copies `old` to `new` when `old` exists and `new` is missing or empty.
/// Returns true when a migration was performed.
pub fn migrate_dir(old: &Path, new: &Path) -> io::Result<bool> {
    if !old.is_dir() || old == new || !dir_is_missing_or_empty(new) {
        return Ok(false);
    }
    copy_tree(old, new, false)?;
    Ok(true)
}

/// Runs all legacy migrations. Failures are reported but never abort startup.
pub fn migrate_legacy_data<R: Runtime>(app: &AppHandle<R>) -> Vec<String> {
    let mut report = Vec::new();
    let mut run = |label: &str, old: Option<PathBuf>, new: Option<PathBuf>| {
        let (Some(old), Some(new)) = (old, new) else { return };
        match migrate_dir(&old, &new) {
            Ok(true) => report.push(format!("migrated {label} from the legacy location")),
            Ok(false) => {}
            Err(e) => report.push(format!("could not migrate {label}: {e}")),
        }
    };

    let app_data = app.path().app_data_dir().ok();
    let legacy_app_data = app_data
        .as_ref()
        .and_then(|dir| dir.parent().map(|parent| parent.join(LEGACY_IDENTIFIER)));
    run("application data", legacy_app_data, app_data);

    run(
        "notification settings",
        dirs::config_dir().map(|dir| dir.join(LEGACY_CONFIG_DIR)),
        dirs::config_dir().map(|dir| dir.join("meet-find")),
    );
    run(
        "templates and models",
        dirs::data_dir().map(|dir| dir.join(LEGACY_DATA_DIR)),
        dirs::data_dir().map(|dir| dir.join("Meet Find")),
    );

    report
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write(path: &Path, contents: &str) {
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, contents).unwrap();
    }

    #[test]
    fn copies_legacy_data_and_leaves_the_original_intact() {
        let root = tempfile::tempdir().unwrap();
        let old = root.path().join("old");
        let new = root.path().join("new");
        write(&old.join("meeting_minutes.sqlite"), "db");
        write(&old.join("models/ggml.bin"), "model");

        assert!(migrate_dir(&old, &new).unwrap());
        assert_eq!(fs::read_to_string(new.join("meeting_minutes.sqlite")).unwrap(), "db");
        assert_eq!(fs::read_to_string(new.join("models/ggml.bin")).unwrap(), "model");
        assert!(old.join("meeting_minutes.sqlite").exists());
        assert!(old.join("models/ggml.bin").exists());
    }

    #[test]
    fn database_is_copied_not_shared_with_the_original() {
        let root = tempfile::tempdir().unwrap();
        let old = root.path().join("old");
        let new = root.path().join("new");
        write(&old.join("meeting_minutes.sqlite"), "original");

        migrate_dir(&old, &new).unwrap();
        fs::write(new.join("meeting_minutes.sqlite"), "changed").unwrap();
        assert_eq!(fs::read_to_string(old.join("meeting_minutes.sqlite")).unwrap(), "original");
    }

    #[test]
    fn does_not_overwrite_existing_data() {
        let root = tempfile::tempdir().unwrap();
        let old = root.path().join("old");
        let new = root.path().join("new");
        write(&old.join("a.txt"), "old");
        write(&new.join("b.txt"), "new");

        assert!(!migrate_dir(&old, &new).unwrap());
        assert!(!new.join("a.txt").exists());
    }

    #[test]
    fn missing_legacy_directory_is_not_an_error() {
        let root = tempfile::tempdir().unwrap();
        assert!(!migrate_dir(&root.path().join("nope"), &root.path().join("new")).unwrap());
    }
}
