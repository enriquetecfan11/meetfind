# Meet Find

Desktop app that records meetings, transcribes them locally and generates summaries.

## Requirements

- [Rust](https://www.rust-lang.org/tools/install) (stable)
- [Node.js](https://nodejs.org/) 18+ and pnpm 9.15.9 (`npm install -g pnpm@9.15.9`)
- Platform build tools: Xcode Command Line Tools (macOS), Visual Studio Build Tools with C++ (Windows), or the Tauri system packages (Linux)
- `cmake` (needed to compile the Whisper/llama native code)

## Development

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm run sidecar      # once: builds llama-helper and copies it to src-tauri/binaries/
pnpm tauri dev
```

`src-tauri/binaries/` must also contain an `ffmpeg-<target-triple>` binary (not tracked in git).

## License

MIT. Based on [Meetily](https://github.com/Zackriya-Solutions/meetily) Community Edition by Zackriya Solutions. See [LICENSE.md](LICENSE.md).
