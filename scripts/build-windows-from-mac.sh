#!/usr/bin/env bash
# Meet Find - cross-build the Windows x64 installer (NSIS .exe) from macOS.
# EXPERIMENTAL: Tauri supports this with caveats. The .msi cannot be built here
# (WiX only runs on Windows); use build-windows.ps1 on Windows for that.
#
#   ./scripts/build-windows-from-mac.sh --ffmpeg /path/to/ffmpeg.exe   (first time)
#   ./scripts/build-windows-from-mac.sh
set -euo pipefail

TRIPLE="x86_64-pc-windows-msvc"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend"
BIN_DIR="$FRONTEND/src-tauri/binaries"
FFMPEG="$BIN_DIR/ffmpeg-$TRIPLE.exe"
OUT="$ROOT/target/$TRIPLE/release"

log()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

FFMPEG_SRC=""
if [[ "${1:-}" == "--ffmpeg" ]]; then
  FFMPEG_SRC="${2:-}"
  [[ -f "$FFMPEG_SRC" ]] || die "ffmpeg file not found: '$FFMPEG_SRC'"
elif [[ $# -gt 0 ]]; then
  die "Unknown argument: $1 (only --ffmpeg <path to ffmpeg.exe>)"
fi

[[ "$(uname -s)" == "Darwin" ]] || die "This script only runs on macOS."

if [[ -f "$HOME/.cargo/env" ]]; then source "$HOME/.cargo/env"; fi
# Homebrew keeps llvm and lld outside the default PATH.
if have brew; then PATH="$(brew --prefix llvm)/bin:$(brew --prefix lld)/bin:$PATH"; fi

# Use Apple's libclang to generate the C bindings: with a very recent Homebrew
# LLVM, whisper-rs-sys gets empty structs ("no field ... on whisper_full_params").
for dir in "$(xcode-select -p)/Toolchains/XcodeDefault.xctoolchain/usr/lib" "$(xcode-select -p)/usr/lib"; do
  if [[ -f "$dir/libclang.dylib" ]]; then export LIBCLANG_PATH="$dir"; break; fi
done

missing=()
have makensis    || missing+=("brew install nsis")
have clang-cl    || missing+=("brew install llvm")
have lld-link    || missing+=("brew install lld")
have cmake       || missing+=("brew install cmake")
have ninja       || missing+=("brew install ninja")
have cargo-xwin  || missing+=("cargo install --locked cargo-xwin")
rustup target list --installed 2>/dev/null | grep -qx "$TRIPLE" || missing+=("rustup target add $TRIPLE")
have npm         || missing+=("brew install node")
if (( ${#missing[@]} )); then
  printf 'Missing tools. Install them and run this script again:\n' >&2
  printf '  %s\n' "${missing[@]}" >&2
  exit 1
fi

mkdir -p "$BIN_DIR"
if [[ -n "$FFMPEG_SRC" ]]; then cp "$FFMPEG_SRC" "$FFMPEG"; fi
[[ -s "$FFMPEG" ]] || die "Missing $FFMPEG. Pass a static Windows build with --ffmpeg <path to ffmpeg.exe>."
file "$FFMPEG" | grep -q "PE32+" || die "$FFMPEG is not a 64-bit Windows executable."

log "Installing JS dependencies"
(cd "$FRONTEND" && npm ci)

# `npm run sidecar` only builds for this Mac, so the Windows sidecar is built here.
log "Building llama-helper for Windows"
(cd "$ROOT" && CMAKE_DISABLE_FIND_PACKAGE_OpenSSL=TRUE cargo xwin build --release -p llama-helper --target "$TRIPLE")
cp "$OUT/llama-helper.exe" "$BIN_DIR/llama-helper-$TRIPLE.exe"

log "Building the Windows installer (this takes several minutes)"
# On a Unix host ort-sys links its DLLs into these folders without creating them.
# Where it looks depends on the Cargo version's target layout, so create both.
mkdir -p "$OUT/examples" "$OUT/deps" "$OUT/build/examples" "$OUT/build/deps"
(cd "$FRONTEND" && npm run tauri build -- --runner cargo-xwin --target "$TRIPLE" --bundles nsis)

log "Done. Installer:"
ls "$OUT"/bundle/nsis/*.exe
printf 'Not code signed. Test it on a real Windows machine before publishing it.\n'
