#!/usr/bin/env bash
# Meet Find - one-time setup for macOS (Apple Silicon).
# Checks/installs toolchain, installs JS deps, builds the llama-helper sidecar
# and provides the ffmpeg sidecar. Safe to re-run.
set -euo pipefail

TRIPLE="aarch64-apple-darwin"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend"
BIN_DIR="$FRONTEND/src-tauri/binaries"

log()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m ok\033[0m  %s\n' "$*"; }
die()  { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

# --- Platform ---------------------------------------------------------------
[[ "$(uname -s)" == "Darwin" ]] || die "This script only supports macOS."
[[ "$(uname -m)" == "arm64" ]]  || die "Only Apple Silicon (arm64) is supported for now."

# --- Xcode Command Line Tools -----------------------------------------------
log "Checking Xcode Command Line Tools"
if xcode-select -p >/dev/null 2>&1; then
  ok "Xcode CLT at $(xcode-select -p)"
else
  xcode-select --install >/dev/null 2>&1 || true
  die "Xcode Command Line Tools are being installed. Finish the installer dialog, then re-run ./scripts/setup.sh"
fi

# --- Homebrew (used for node, cmake, ffmpeg when missing) --------------------
brew_install() {
  have brew || die "'$1' is missing and Homebrew is not installed. Install Homebrew (https://brew.sh) or install '$1' manually, then re-run."
  log "Installing $1 with Homebrew"
  brew install "$1"
}

# --- Rust ---------------------------------------------------------------------
log "Checking Rust"
if [[ -f "$HOME/.cargo/env" ]]; then source "$HOME/.cargo/env"; fi
if have rustc && have cargo; then
  ok "$(rustc --version)"
else
  log "Installing Rust (rustup, stable toolchain)"
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain stable
  source "$HOME/.cargo/env"
  ok "$(rustc --version)"
fi

# --- Node.js ------------------------------------------------------------------
log "Checking Node.js (18+)"
if ! have node; then brew_install node; fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[[ "$NODE_MAJOR" -ge 18 ]] || die "Node.js $(node -v) is too old; version 18 or newer is required."
ok "node $(node -v)"

# --- npm ----------------------------------------------------------------------
log "Checking npm"
have npm || die "npm was not found; reinstall Node.js (npm is bundled with it)."
ok "npm $(npm --version)"

# --- cmake --------------------------------------------------------------------
log "Checking cmake"
if ! have cmake; then brew_install cmake; fi
ok "$(cmake --version | head -n1)"

# --- JS dependencies ------------------------------------------------------------
if [[ -f "$FRONTEND/package-lock.json" ]]; then
  log "Installing JS dependencies (npm ci)"
  (cd "$FRONTEND" && npm ci)
else
  log "No package-lock.json found; installing JS dependencies (npm install) and generating it"
  (cd "$FRONTEND" && npm install)
fi

# --- llama-helper sidecar -------------------------------------------------------
log "Building llama-helper sidecar (first build can take several minutes)"
(cd "$FRONTEND" && npm run sidecar)
[[ -s "$BIN_DIR/llama-helper-$TRIPLE" ]] || die "llama-helper-$TRIPLE was not produced in $BIN_DIR"
ok "llama-helper-$TRIPLE"

# --- ffmpeg sidecar -------------------------------------------------------------
log "Providing ffmpeg sidecar"
mkdir -p "$BIN_DIR"
FFMPEG_DEST="$BIN_DIR/ffmpeg-$TRIPLE"
if [[ -s "$FFMPEG_DEST" ]]; then
  ok "ffmpeg-$TRIPLE already present"
else
  if ! have ffmpeg; then brew_install ffmpeg; fi
  FFMPEG_SRC="$(command -v ffmpeg)"
  ln -sf "$FFMPEG_SRC" "$FFMPEG_DEST"
  [[ -s "$FFMPEG_DEST" ]] || die "Could not link ffmpeg from $FFMPEG_SRC"
  "$FFMPEG_DEST" -version >/dev/null 2>&1 || die "$FFMPEG_DEST does not run; reinstall ffmpeg."
  ok "linked $FFMPEG_SRC -> ffmpeg-$TRIPLE"
fi

printf '\n\033[1;32mSetup complete.\033[0m Run ./scripts/dev.sh to start Meet Find.\n'
