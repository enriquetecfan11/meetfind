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

## License

MIT.
