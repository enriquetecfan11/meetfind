#!/usr/bin/env bash
# Meet Find - build the macOS app and .dmg (Apple Silicon).
# Run ./scripts/setup.sh once before the first build.
set -euo pipefail

TRIPLE="aarch64-apple-darwin"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend"
FFMPEG="$FRONTEND/src-tauri/binaries/ffmpeg-$TRIPLE"
BUNDLE="$ROOT/target/release/bundle"

log()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33mwarning:\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

[[ "$(uname -s)" == "Darwin" && "$(uname -m)" == "arm64" ]] || die "Only macOS on Apple Silicon is supported."

if [[ -f "$HOME/.cargo/env" ]]; then source "$HOME/.cargo/env"; fi

xcode-select -p >/dev/null 2>&1 || die "Xcode Command Line Tools are missing. Run ./scripts/setup.sh"
have cargo || die "Rust is missing. Run ./scripts/setup.sh"
have npm   || die "Node.js/npm is missing. Run ./scripts/setup.sh"
have cmake || die "cmake is missing. Run ./scripts/setup.sh"
[[ -s "$FFMPEG" ]] || die "Missing sidecar: $FFMPEG. Run ./scripts/setup.sh"

# A Homebrew ffmpeg only runs on machines that have the same libraries installed.
PORTABLE=1
if otool -L "$FFMPEG" | grep -qE '/(opt/homebrew|usr/local)/'; then
  PORTABLE=0
fi

cd "$FRONTEND"
log "Installing JS dependencies"
npm ci
log "Building llama-helper sidecar"
npm run sidecar
log "Building the app (this takes several minutes)"
npm run tauri build -- --bundles app,dmg

log "Done. Output:"
ls -d "$BUNDLE"/macos/*.app "$BUNDLE"/dmg/*.dmg

if [[ "$PORTABLE" == 0 ]]; then
  warn "The bundled ffmpeg depends on Homebrew libraries: this build will NOT work on other Macs."
  warn "Replace $FFMPEG with a static ffmpeg build and run this script again."
fi
warn "The app is signed ad hoc and not notarized: macOS will block it on first launch on other Macs."
