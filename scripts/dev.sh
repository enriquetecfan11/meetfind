#!/usr/bin/env bash
# Meet Find - launch the desktop app in development mode (macOS, Apple Silicon).
# Verifies prerequisites and then runs `npm run tauri dev`.
set -euo pipefail

TRIPLE="aarch64-apple-darwin"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend"
BIN_DIR="$FRONTEND/src-tauri/binaries"

die()  { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; printf 'Run ./scripts/setup.sh to fix this.\n' >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

[[ "$(uname -s)" == "Darwin" && "$(uname -m)" == "arm64" ]] || { echo "error: only macOS on Apple Silicon is supported." >&2; exit 1; }

if [[ -f "$HOME/.cargo/env" ]]; then source "$HOME/.cargo/env"; fi

xcode-select -p >/dev/null 2>&1                  || die "Xcode Command Line Tools are missing."
have rustc && have cargo                         || die "Rust is missing."
have node                                        || die "Node.js is missing."
have cmake                                       || die "cmake is missing."
have npm                                         || die "npm is missing."
[[ -d "$FRONTEND/node_modules" ]]                || die "JS dependencies are not installed."
[[ -s "$BIN_DIR/llama-helper-$TRIPLE" ]]         || die "Missing sidecar: $BIN_DIR/llama-helper-$TRIPLE"
[[ -s "$BIN_DIR/ffmpeg-$TRIPLE" ]]               || die "Missing sidecar: $BIN_DIR/ffmpeg-$TRIPLE"

echo "All prerequisites found. Starting Meet Find (npm run tauri dev)..."
cd "$FRONTEND"
exec npm run tauri dev
