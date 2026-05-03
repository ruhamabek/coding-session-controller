# Coding Session Enforcer 

A premium TypeScript utility that auto-detects code editors and shouts at you (literally) when you go over your session limit. Designed to discourage over-coding and ensure you take breaks.

## Features

- **Auto-Detection**: Monitors process lists for popular editors like Zed, VS Code, Cursor, Vim, and even Antigravity!
- **High-Quality TTS**: Integrated with **Kokoro TTS** for smooth, expressive, and realistic voice notifications.
- **Emotional Escalation**:
  - Starts with a polite female voice (`af_heart`).
  - Becomes stern and high-energy (`af_sky`) as the deadline approaches.
  - Switches to an aggressive male voice (`am_michael`) and speeds up if you continue coding past your limit.
- **Natural Time Formatting**: Speaks time in human-readable phrases (e.g., "5 seconds" or "1 hour and 2 minutes") instead of digital clock formats.
- **Progressive UI**: Displays a live progress bar and "over-limit" timer in the terminal.

## Installation

Ensure you have [Bun](https://bun.sh/) installed.

```bash
bun install
```

### System Dependencies
For Linux users, ensure `espeak-ng` and `aplay` are installed for TTS fallback and audio playback:
```bash
sudo apt-get install espeak-ng alsa-utils
```

## Usage

Start a session with a time limit:
```bash
bun index.ts --limit 1h --editors zed,code
```

### Options
- `--limit <time>`: Session limit (e.g., `3h`, `90m`, `2h30m`, `45m`).
- `--editors <list>`: Comma-separated list of process names to watch.
- `--poll <secs>`: How often to check for running editors (default: 5s).
- `--platform <name>`: Override platform detection (`macos`, `linux`, `windows`).

### Examples
```bash
# 2.5 hour session
bun index.ts --limit 2h30m

# 1 hour limit watching specific editors
bun index.ts --limit 1h --editors zed,cursor,code

# Quick test (5 seconds)
bun start -- --limit 5s --poll 1
```

## Development

- **Build**: `bun run build`
- **Watch mode**: `bun run dev`
 
## Technical Context
- **TTS Engine**: [kokoro-js](https://github.com/janhq/kokoro-js)
- **Runtime**: Bun / Node.js
- **Model**: ONNX version of Kokoro-82M
