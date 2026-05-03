 import * as os from "os";
 
 
export type Platform = "macos" | "windows" | "linux";

export interface Config {
  limitSecs: number;
  editors: string[];
  pollMs: number;
  platform: Platform;
}

export interface SessionState {
  elapsed: number;
  warnFired: boolean;
  limitFired: boolean;
  shoutCount: number;
  lastShoutTime: number;
}

 
export const WARN_MSG =
  "Hey. Start wrapping up.";

export const LIMIT_MSG =
  "Time is up. You set a limit and it has passed. Close the editor and step away.";

export const SHOUT_MSGS: string[] = [
  "Hey! You are STILL coding! You promised yourself you would stop. Close the editor. Right now.",
  "This is your second warning. You have been over your limit. Stop. Log off. Walk away.",
  "Seriously?! You are still going?! This is not okay. Close it. I am not joking.",
  "You need to stop coding RIGHT NOW. You said you would stop and you lied to yourself. Close it!",
  "CLOSE THE EDITOR. CLOSE IT. I am begging you. You have been at this way too long. STOP!",
];

 
export function fmt(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

/** Human-readable time for TTS (e.g. "1 hour, 2 minutes, and 5 seconds") */
export function fmtSpeak(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (m > 0) parts.push(`${m} minute${m === 1 ? "" : "s"}`);
  if (s > 0 || parts.length === 0) parts.push(`${s} second${s === 1 ? "" : "s"}`);
  
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  const last = parts.pop();
  return `${parts.join(", ")}, and ${last}`;
}

export function parseLimit(input: string): number | null {
  const s = input.trim().toLowerCase();
  let total = 0;
  const pattern = /(\d+)([hm]?)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(s)) !== null) {
    const val = parseInt(match[1], 10);
    if (match[2] === "h") total += val * 3600;
    else if (match[2] === "m") total += val * 60;
    else total += val;
  }
  return total > 0 ? total : null;
}

export function detectPlatform(): Platform {
  const p = os.platform();
  if (p === "darwin") return "macos";
  if (p === "win32") return "windows";
  return "linux";
}

export function progressBar(elapsed: number, limitSecs: number, width = 30): string {
  const pct = Math.min(elapsed / limitSecs, 1.0);
  const filled = Math.round(pct * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

export function clearLine(): void {
  process.stdout.write("\r\x1b[K");
}
