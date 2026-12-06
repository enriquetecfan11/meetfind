// ============================================================================
// FFmpeg sidecar check
// ============================================================================
// FFmpeg is declared in `externalBin` and is not tracked in git. Fail early with
// an actionable message instead of letting the Tauri bundler report a generic
// "resource path doesn't exist" error.

/// Fails the build when `binaries/ffmpeg-<target-triple>` is missing or empty.
pub fn ensure_ffmpeg_binary() {
    let target = std::env::var("TARGET")
        .or_else(|_| std::env::var("HOST"))
        .expect("Neither TARGET nor HOST environment variable set");

    let binary_name = if target.contains("windows") {
        format!("ffmpeg-{}.exe", target)
    } else {
        format!("ffmpeg-{}", target)
    };

    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR")
        .expect("CARGO_MANIFEST_DIR environment variable not set");
    let binaries_dir = std::path::PathBuf::from(&manifest_dir).join("binaries");
    let binary_path = binaries_dir.join(&binary_name);

    // Re-run the build script when the binary is added, replaced or removed.
    println!("cargo:rerun-if-changed={}", binary_path.display());

    let is_usable = std::fs::metadata(&binary_path)
        .map(|m| m.is_file() && m.len() > 0)
        .unwrap_or(false);

    if !is_usable {
        panic!(
            "\n\nMissing FFmpeg sidecar binary: {}\n\n\
             Meet Find requires an FFmpeg executable named '{}' for target '{}'.\n\
             Copy a static FFmpeg build there (it is not tracked in git), e.g. on the host platform:\n\
             \x20   cp \"$(which ffmpeg)\" \"{}\"\n\
             and make sure it is executable (chmod +x). See README.md for requirements.\n",
            binary_path.display(),
            binary_name,
            target,
            binary_path.display()
        );
    }
}
