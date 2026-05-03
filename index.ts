#!/usr/bin/env node
import {
  Config,
  SessionState,
  Platform,
  WARN_MSG,
  LIMIT_MSG,
  SHOUT_MSGS,
  fmt,
  fmtSpeak,
  parseLimit,
  detectPlatform,
  progressBar,
  clearLine,
} from "./core.js";
import { speak, getLinuxTts } from "./tts.js";
import { findRunningEditor, defaultEditors } from "./watcher.js";

 
function parseArgs(): Partial<Config> & { help?: boolean } {
  const args = process.argv.slice(2);
  const result: Partial<Config> & { help?: boolean } = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") {
      result.help = true;
    } else if (arg === "--limit" && args[i + 1]) {
      const secs = parseLimit(args[++i]);
      if (secs) result.limitSecs = secs;
    } else if (arg === "--editors" && args[i + 1]) {
      result.editors = args[++i].split(",").map((e) => e.trim().toLowerCase());
    } else if (arg === "--poll" && args[i + 1]) {
      result.pollMs = parseInt(args[++i], 10) * 1000;
    } else if (arg === "--platform" && args[i + 1]) {
      result.platform = args[++i] as Platform;
    }
  }

  return result;
}

function printHelp(platform: Platform): void {
  console.log(`
  Coding Session Enforcer

  Usage:
    bun index.ts [options]

  Options:
    --limit    <time>     Session limit (default: 3h)
                          Examples: 3h, 90m, 2h30m, 45m
    --editors  <list>     Comma-separated editor names to watch
                          Default list covers: Zed, VS Code, Cursor, Vim, etc.
    --poll     <secs>     How often to check processes (default: 5)
    --platform <name>     Override platform detection: macos | windows | linux
    --help                Show this help

  Examples:
    bun index.ts --limit 2h30m
    bun index.ts --limit 1h --editors zed,cursor,code
    bun index.ts --limit 45m --poll 3
  `);
}

 
const SHOUT_INTERVAL_SECS = 1800; // 30 minutes

async function waitForEditor(config: Config): Promise<string> {
  process.stdout.write("  Waiting for editor to open…");

  return new Promise((resolve) => {
    const check = () => {
      const found = findRunningEditor(config.platform, config.editors);
      if (found) {
        clearLine();
        resolve(found);
      } else {
        setTimeout(check, config.pollMs);
      }
    };
    check();
  });
}

async function runSession(config: Config): Promise<void> {
  const editorName = await waitForEditor(config);

  console.log(`  Detected: ${editorName} — timer started!`);
  await speak(config.platform, `${editorName} is open. Session timer started. You have ${fmtSpeak(config.limitSecs)}.`, { useKokoro: true });

  const state: SessionState = {
    elapsed: 0,
    warnFired: false,
    limitFired: false,
    shoutCount: 0,
    lastShoutTime: 0,
  };

  const startTime = Date.now();
  console.log();

  return new Promise(async (resolve) => {
    const tick = async () => {
      state.elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = config.limitSecs - state.elapsed;
      const over = Math.max(0, state.elapsed - config.limitSecs);

      // Render progress line
      const bar = progressBar(state.elapsed, config.limitSecs);
      const tag = over > 0
        ? `+${fmt(over)} \x1b[31mOVER\x1b[0m`
        : `${fmt(remaining)} left`;
      process.stdout.write(`\r  [${bar}] ${fmt(state.elapsed)}  ${tag}   `);

      // Editor closed?
      if (!findRunningEditor(config.platform, config.editors)) {
        console.log(`\n\n  Editor closed after ${fmt(state.elapsed)}. Good job!`);
        await speak(config.platform, `Editor closed. You coded for ${fmtSpeak(state.elapsed)}. Well done.`, { useKokoro: true });
        resolve();
        return;
      }

       if (!state.warnFired && remaining > 0 && remaining <= 300) {
        state.warnFired = true;
        await speak(config.platform, WARN_MSG, { macosRate: 160, linuxSpeed: 155, useKokoro: true, voice: "af_sky" });
      }

       if (!state.limitFired && state.elapsed >= config.limitSecs) {
        state.limitFired = true;
        console.log(`\n\n  \x1b[31mTIME'S UP\x1b[0m — ${fmt(config.limitSecs)} reached!\n`);
        await speak(config.platform, LIMIT_MSG, { macosRate: 155, linuxSpeed: 150, useKokoro: true, voice: "am_michael" });
        state.lastShoutTime = Date.now();
      }

       if (
        state.limitFired &&
        (Date.now() - state.lastShoutTime) / 1000 >= SHOUT_INTERVAL_SECS
      ) {
        const msg = SHOUT_MSGS[Math.min(state.shoutCount, SHOUT_MSGS.length - 1)];
        const speedBoost = Math.min(state.shoutCount * 20, 100);
        console.log(`\n  \x1b[35mSHOUT #${state.shoutCount + 1}\x1b[0m — ${fmt(over)} over limit\n`);
        await speak(config.platform, msg, {
          macosRate: Math.min(175 + state.shoutCount * 15, 270),
          linuxSpeed: 160 + speedBoost,
          useKokoro: true,
          voice: "am_michael",
        });
        state.shoutCount++;
        state.lastShoutTime = Date.now();
      }

      setTimeout(() => tick(), 1000);
    };

    tick();
  });
}

 
async function main(): Promise<void> {
  const args = parseArgs();
  const platform = args.platform ?? detectPlatform();

  if (args.help) {
    printHelp(platform);
    process.exit(0);
  }

  const config: Config = {
    limitSecs: args.limitSecs ?? 3 * 3600,
    editors: args.editors ?? defaultEditors(platform),
    pollMs: args.pollMs ?? 5000,
    platform,
  };

  console.log(`\n  \x1b[1mCoding Session Enforcer\x1b[0m`);
  console.log(`  Platform : ${platform}`);
  if (platform === "linux") {
    console.log(`  TTS      : ${getLinuxTts() ?? "\x1b[31mNONE — install espeak-ng\x1b[0m"}`);
  }
  console.log(`  Watching : ${config.editors.slice(0, 6).join(", ")}${config.editors.length > 6 ? "…" : ""}`);
  console.log(`  Limit    : ${fmt(config.limitSecs)}`);
  console.log(`  Ctrl+C to quit\n`);

  console.log("Preloading Kokoro...");
  const { initKokoro } = await import("./tts.js");
  initKokoro();

  process.on("SIGINT", () => {
    console.log("\n\n  Stopped.");
    process.exit(0);
  });

  await runSession(config);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
