# Meet Find - build the Windows installers (NSIS and MSI), x64 only.
# Must run on Windows. Requirements: Rust (MSVC toolchain), Node.js 18+, cmake,
# Visual Studio Build Tools with C++, and LLVM (libclang).
#
#   powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1
#   ... -FfmpegPath C:\tools\ffmpeg\bin\ffmpeg.exe   (first build: static ffmpeg)
#   ... -Features vulkan                             (GPU transcription: vulkan or cuda)
param(
    [string]$FfmpegPath = "",
    [ValidateSet("", "vulkan", "cuda", "openblas")]
    [string]$Features = ""
)

$ErrorActionPreference = "Stop"

$Triple = "x86_64-pc-windows-msvc"
$Root = Split-Path -Parent $PSScriptRoot
$Frontend = Join-Path $Root "frontend"
$BinDir = Join-Path $Frontend "src-tauri\binaries"
$Ffmpeg = Join-Path $BinDir "ffmpeg-$Triple.exe"
$Bundle = Join-Path $Root "target\release\bundle"

function Step($Message) { Write-Host "==> $Message" -ForegroundColor Cyan }
function Fail($Message) { Write-Host "error: $Message" -ForegroundColor Red; exit 1 }

# Native commands do not stop the script on failure by themselves.
function Invoke-Checked([scriptblock]$Command) {
    & $Command
    if ($LASTEXITCODE -ne 0) { Fail "Command failed ($LASTEXITCODE): $Command" }
}

if ($env:OS -ne "Windows_NT") { Fail "This script only runs on Windows." }

foreach ($Tool in "cargo", "rustc", "node", "npm", "cmake") {
    if (-not (Get-Command $Tool -ErrorAction SilentlyContinue)) { Fail "'$Tool' is not on PATH." }
}
if (-not (rustc -vV | Select-String "host: $Triple")) { Fail "Rust must use the $Triple toolchain." }
if (-not $env:LIBCLANG_PATH -and -not (Get-Command clang -ErrorAction SilentlyContinue)) {
    Write-Warning "LLVM was not found. If the build fails looking for libclang, install LLVM and set LIBCLANG_PATH."
}

# ffmpeg sidecar (not tracked in git). It must be a static build, not a package manager shim.
New-Item -ItemType Directory -Force -Path $BinDir | Out-Null
if ($FfmpegPath) { Copy-Item -Path $FfmpegPath -Destination $Ffmpeg -Force }
if (-not (Test-Path $Ffmpeg)) {
    Fail "Missing $Ffmpeg. Download a static ffmpeg build and pass -FfmpegPath <path to ffmpeg.exe>."
}
if ((Get-Item $Ffmpeg).Length -lt 5MB) {
    Fail "$Ffmpeg is too small to be a static ffmpeg build (probably a shim)."
}

# npm.cmd, not npm: the npm.ps1 shim can swallow the "--" separator.
Push-Location $Frontend
try {
    Step "Installing JS dependencies"
    Invoke-Checked { npm.cmd ci }
    Step "Building llama-helper sidecar"
    Invoke-Checked { npm.cmd run sidecar }
    Step "Building the app (this takes several minutes)"
    if ($Features) {
        Invoke-Checked { npm.cmd run tauri build -- --bundles "nsis,msi" --features $Features }
    } else {
        Invoke-Checked { npm.cmd run tauri build -- --bundles "nsis,msi" }
    }
} finally {
    Pop-Location
}

Step "Done. Installers:"
Get-ChildItem -Path "$Bundle\nsis\*.exe", "$Bundle\msi\*.msi" | ForEach-Object { Write-Host $_.FullName }
Write-Warning "The installers are not code signed: Windows SmartScreen will warn users."
