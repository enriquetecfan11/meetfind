<p align="center">
  <img src="assets/logo-meetfind.png" alt="MeetFind" width="420">
</p>

# Meet Find

Desktop app that records meetings, transcribes them locally and generates summaries.

## Requirements

- [Rust](https://www.rust-lang.org/tools/install) (stable)
- [Node.js](https://nodejs.org/) 18+ (includes npm)
- Platform build tools: Xcode Command Line Tools (macOS), Visual Studio Build Tools with C++ (Windows), or the Tauri system packages (Linux)
- `cmake` (needed to compile the Whisper/llama native code)

## Quick start (macOS, Apple Silicon)

```bash
./scripts/setup.sh   # once: installs/checks toolchain, JS deps, llama-helper and ffmpeg sidecars
./scripts/dev.sh     # verifies prerequisites and runs `npm run tauri dev`
```

`setup.sh` installs Rust, Node.js (with npm) and cmake when missing (Homebrew is used for Node.js, cmake and ffmpeg). Windows and Linux are not covered by these scripts yet.

## Manual development

```bash
cd frontend
npm ci
npm run sidecar      # once: builds llama-helper and copies it to src-tauri/binaries/
npm run tauri dev
```

`src-tauri/binaries/` must also contain an `ffmpeg-<target-triple>` binary (not tracked in git); the build fails with an explicit message if it is missing.

## Building installers

Native builds go to `target/release/bundle/`.

```bash
./scripts/build-mac.sh   # macOS (Apple Silicon): .app and .dmg; run setup.sh first
```

From macOS you can also cross-build the Windows NSIS `.exe` (experimental, output in `target/x86_64-pc-windows-msvc/release/bundle/nsis/`). The script lists any missing tool. The `.msi` can only be built on Windows.

```bash
./scripts/build-windows-from-mac.sh --ffmpeg /path/to/ffmpeg.exe   # --ffmpeg only the first time
```

```powershell
# Windows x64: NSIS and MSI. -FfmpegPath is needed the first time (static ffmpeg build)
powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1 -FfmpegPath C:\tools\ffmpeg.exe
```

Installers are not code signed or notarized yet, so macOS and Windows warn on first launch.

## Languages

The interface is available in Spanish (default) and English, chosen in **Settings > General**.

- Frontend text lives in `frontend/src/i18n/locales/{es,en}.json` (react-i18next, English is the fallback). The choice is stored in `preferences.json` (key `ui_language`) through plugin-store; there are no per-language routes because the app is a static export.
- Tray menu, notifications and native dialog filters are translated in Rust (`frontend/src-tauri/src/i18n.rs`); the frontend keeps Rust in sync through the `set_ui_language` command.
- Backend errors and notices that the UI shows carry a stable `code` (plus optional `params`); the frontend translates them in `frontend/src/lib/errorCodes.ts` and falls back to the English text for unknown codes.
- Summary templates are in `frontend/src-tauri/templates/` (English) and `templates/es/` (Spanish, same ids). When the summary language is Spanish the report is written directly in Spanish.
- Whisper transcription defaults to Spanish; "Auto Detect" remains an option in the transcription language selector.

To add a language, add a locale JSON, register it in `frontend/src/i18n/index.ts`, extend `i18n.rs`, and add `templates/<lang>/`.

## License

MIT.
