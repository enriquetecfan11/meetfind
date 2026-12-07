# Agent Guide for Meet Find

These instructions apply to AI coding agents working in this repository.

## Execution Rule

**Do not execute anything unless the user explicitly asks for it.** This covers builds, dev servers, tests, linters, type checks, installs, scripts, the app itself, and any other command that runs code or changes the environment. Reading and editing files is allowed. If a command would help, say which one and why, then wait for the user to say so.

## Project Overview

- Meet Find is a desktop application for recording meetings, transcribing audio, and generating summaries.
- The app lives in `frontend/`: Next.js/React provides the UI, and the Rust/Tauri core handles native behavior, audio, persistence, transcription, and summary orchestration.
- Local transcription uses Whisper or Parakeet. Summaries use the configured local or cloud provider; do not assume every provider runs locally.
- Frontend code invokes Tauri commands; Rust emits events that update frontend state. Preserve existing command contracts, event payloads, and state ownership.
- The app is self-contained: there is no separate backend service. Analytics, telemetry, automatic updates, and licensing were removed on purpose; do not reintroduce network services without being asked.
- `llama-helper/` is a Rust sidecar used for built-in summaries. It is a workspace member and is declared in `externalBin` in `tauri.conf.json`.

## Development Commands

Use npm (bundled with Node.js 18+; the lockfile is `frontend/package-lock.json`). Commands run from `frontend/`; see the Execution Rule before running any of them.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the committed dependency set |
| `npm run sidecar` | Build `llama-helper` and stage it in `src-tauri/binaries/` (needed once, and when the target changes) |
| `npm run tauri dev` | Run the full desktop app |
| `npm run tauri build` | Build the desktop app for production |

On macOS and Linux, `./dev.sh` from the repository root loads `~/.cargo/env` and then runs `npm run tauri dev`; it helps when the shell does not have `cargo` on its `PATH`. With zsh it also appends that load line to `.zshrc` if it is missing. `./dev.sh --reset` first renames `onboarding-status.json` to `.bak` so onboarding runs again.

Installers are built from the repository root with `scripts/build-mac.sh` (Apple Silicon) or `scripts/build-windows.ps1` (x64, run on Windows). `scripts/build-windows-from-mac.sh` cross-builds only the Windows NSIS installer (experimental); in `build.rs`, check `CARGO_CFG_TARGET_OS` rather than `cfg!(target_os)`. App icons come from `npm run tauri icon ../assets/icono-meetfind-cuadrado.png`.

`src-tauri/binaries/` must also contain an `ffmpeg-<target-triple>` binary; it is not tracked in git, and the build (`build.rs`) fails with an explicit message if it is missing. Use the Tauri app for development and validation; a standalone Next.js server does not exercise native commands, audio, or permissions. See [README.md](README.md) for requirements.

## Working in This Repository

- Read the relevant source before editing and follow existing patterns. Keep changes focused on the requested problem.
- Implement native behavior through existing Rust services and Tauri commands/events. Check callers and listeners when changing an interface.
- Check source and configuration before repeating technical examples or assumptions.

## Engineering Guardrails

- Preserve both audio outputs: recordings receive mixed audio, while transcription receives VAD-selected speech. A change to one path must not silently break the other.
- Preserve sample-rate conversions and the channel-drain/flush behavior during recording shutdown. Read the current pipeline and VAD implementation rather than assuming timing constants.
- Follow existing shared-state synchronization and async boundaries. Do not block async tasks or audio callbacks with expensive work.
- Use `perf_debug!()` and `perf_trace!()` for hot-path logging that should disappear in release builds. Keep pipeline and worker diagnostics aggregated rather than adding per-chunk logs.
- Reuse `AudioBufferPool` where applicable instead of adding avoidable audio-buffer allocations.
- Use Tauri path APIs for application files; do not hardcode platform-specific paths. Preserve platform permission handling.
- Use "microphone" and "system" consistently for audio-device roles. Keep errors user-friendly and logs diagnostic without exposing private meeting content.
- The UI follows the system light/dark theme. In `frontend/theme.js`, `blue` is the Mint accent and `white` backgrounds are the theme surface. Put `text-brand-midnight` on solid `bg-blue-*` fills (or use `bg-primary text-primary-foreground`), and check new UI in both modes.
- Interface text is not selectable (`globals.css`). Add the `selectable` class to content users may want to copy, such as transcripts and paths.
- The brand is written "MeetFind" in the interface. The bundle `productName` and some Rust strings (tray, notifications) still say "Meet Find".

## Source Map

| Area | Start here |
| --- | --- |
| Tauri entry point and command registration | [lib.rs](frontend/src-tauri/src/lib.rs) |
| Meeting persistence | [database/](frontend/src-tauri/src/database/) |
| Recording commands and lifecycle | [recording_commands.rs](frontend/src-tauri/src/audio/recording_commands.rs), [recording_manager.rs](frontend/src-tauri/src/audio/recording_manager.rs) |
| Device discovery and platform configuration | [devices/](frontend/src-tauri/src/audio/devices/) |
| Audio permissions | [permissions.rs](frontend/src-tauri/src/audio/permissions.rs) |
| Audio capture | [capture/](frontend/src-tauri/src/audio/capture/) |
| Mixing, resampling, and VAD | [pipeline.rs](frontend/src-tauri/src/audio/pipeline.rs), [vad.rs](frontend/src-tauri/src/audio/vad.rs) |
| Recording output | [recording_saver.rs](frontend/src-tauri/src/audio/recording_saver.rs) |
| Transcription providers and workers | [transcription/](frontend/src-tauri/src/audio/transcription/) |
| Whisper model loading and acceleration | [whisper_engine/](frontend/src-tauri/src/whisper_engine/) |
| Parakeet model loading and inference | [parakeet_engine/](frontend/src-tauri/src/parakeet_engine/) |
| Summary providers and orchestration | [summary/](frontend/src-tauri/src/summary/) |
| Recording UI and shared frontend state | [page.tsx](frontend/src/app/page.tsx), [SidebarProvider.tsx](frontend/src/components/Sidebar/SidebarProvider.tsx), [RecordingStateContext.tsx](frontend/src/contexts/RecordingStateContext.tsx) |
| Project documentation (index, architecture, screens, diagrams, technical debt) | [docs/README.md](docs/README.md), [docs/architecture.md](docs/architecture.md); the Tauri command and event map is in [docs/diagramas/comandos-y-eventos.html](docs/diagramas/comandos-y-eventos.html) |
| Pending work | [TODO.md](TODO.md) |

## Verification and Privacy

- When the user asks for verification, exercise the changed path in the Tauri app and check relevant platform permissions, devices, and models for native/audio work.
- Use existing frontend tests under `frontend/tests/` and Rust tests for the affected subsystem. Inspect their runner and configuration before choosing commands; do not assume an `npm test` script exists.
- Report exactly what ran, observed results, the platform, and what remains untested. Never invent build, test, or hardware results. If nothing was run, say so.
- Use synthetic or redacted reproduction data. Never share private recordings, transcripts, credentials, or unredacted logs and attachments.

## Documentation

- Whenever you finish touching anything, document what is important in its corresponding screen document under [docs/screens/](docs/screens/) (index in [docs/README.md](docs/README.md)). Update the screen's diagram source in `docs/diagramas/fuentes/` when its flow changes.
- For a new screen, create `docs/screens/<name>.md` and its diagram source in `docs/diagramas/fuentes/`, then register it in `docs/README.md` and in the `nav` of `mkdocs.yml`; without the `nav` entry it does not appear on the site.
- When a change affects the structure, commands, events, rules, or workflow described in this file, update `AGENTS.md` in the same change. This file must always reflect the current state of the project.
- `TODO.md` is the list of pending work: mark tasks as done when you close them and add new ones you discover.
- Pushing changes to `docs/`, `mkdocs.yml`, or `.github/workflows/docs.yml` triggers a workflow that publishes the documentation site on GitHub Pages; treat it as publication under the rules below.

## Git and Publication

- Do not commit, push, create issues or PRs, or post comments without explicit user authorization for that action. Permission to edit locally is not permission to publish.
- Before requesting publication authorization, provide a concise change explanation, verification results, and known limitations.
