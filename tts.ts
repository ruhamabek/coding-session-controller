import { spawn, execSync } from "child_process";
import { Platform } from "./core.js";
import { KokoroTTS } from "kokoro-js";

let kokoro: KokoroTTS | null = null;

async function initKokoro(): Promise<KokoroTTS | null> {
  if (kokoro) return kokoro;
  console.log("Loading Kokoro model...");
  try {
    kokoro = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
      dtype: "q8",
      device: "cpu",
    });
    console.log("Kokoro model loaded!");
    return kokoro;
  } catch (e) {
    console.error("Kokoro load failed:", e);
    return null;
  }
}

function speakMacos(text: string, rate: number): void {
  spawn("say", ["-r", String(rate), text], { detached: true, stdio: "ignore" }).unref();
}

function speakWindows(text: string, rate: number): void {
  const ps = `
    Add-Type -AssemblyName System.Speech;
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;
    $s.Rate = ${Math.round((rate - 175) / 25)};
    $s.Speak('${text.replace(/'/g, "''")}');
  `.trim();
  spawn("powershell", ["-NoProfile", "-Command", ps], {
    detached: true,
    stdio: "ignore",
  }).unref();
}

function detectLinuxTts(): string | null {
  for (const cmd of ["espeak-ng", "espeak", "festival"]) {
    try {
      execSync(`which ${cmd}`, { stdio: "ignore" });
      return cmd;
    } catch {}
  }
  return null;
}

const linuxTts = detectLinuxTts();

async function speakWithKokoro(text: string, speed: number = 1, voice: string = "af_heart"): Promise<void> {
  const tts = await initKokoro();
  if (!tts) {
    console.error(`[Kokoro] Fallback to system TTS: Engine not initialized. Message: "${text.slice(0, 20)}..."`);
    if (linuxTts) {
      spawn(linuxTts, ["-s", String(Math.round(speed * 160)), "-a", "200", text], { detached: true, stdio: "ignore" }).unref();
    } else {
      console.warn(`[TTS Fallback] ${text}`);
    }
    return;
  }

  const tmpFile = `/tmp/kokoro-${Date.now()}.wav`;
  try {
    console.log(`[Kokoro] Generating (${voice}, speed: ${speed.toFixed(2)}): "${text.slice(0, 30)}${text.length > 30 ? "..." : ""}"`);
    const audio = await tts.generate(text, { voice: voice as any, speed });
    await audio.save(tmpFile);
    
    console.log("[Kokoro] Playing...");
    const play = spawn("aplay", [tmpFile], { stdio: "ignore" });
    
    play.on("close", () => {
      try {
        spawn("rm", [tmpFile], { stdio: "ignore" }).unref();
      } catch {}
    });

    play.on("error", (err) => {
      console.error("[Kokoro] Playback error:", err);
    });

  } catch (e) {
    console.error(`[Kokoro] Fallback to system TTS: Generation failed. Error: ${e}. Message: "${text.slice(0, 20)}..."`);
    // Fallback to system TTS if generation fails
    if (linuxTts) {
      spawn(linuxTts, ["-s", "160", "-a", "200", text], { detached: true, stdio: "ignore" }).unref();
    }
  }
}

async function speakLinux(text: string, speed: number): Promise<void> {
  if (!linuxTts) {
    await speakWithKokoro(`No TTS engine found. Install espeak-ng. Message: ${text}`, 1);
    return;
  }

  if (linuxTts === "espeak-ng" || linuxTts === "espeak") {
    spawn(linuxTts, ["-s", String(speed), "-a", "200", text], {
      detached: true,
      stdio: "ignore",
    }).unref();
  } else if (linuxTts === "festival") {
    const proc = spawn("festival", ["--tts"], { stdio: ["pipe", "ignore", "ignore"] });
    proc.stdin.write(text);
    proc.stdin.end();
  }
}

 
export interface SpeakOptions {
  /** macOS `say` rate (words per min). Default 175. */
  macosRate?: number;
  /** Windows PowerShell rate (-10 to 10). Mapped from macosRate scale. */
  windowsRate?: number;
  /** espeak speed. Default 160. */
  linuxSpeed?: number;
  /** Use Kokoro TTS on Linux (for warnings) */
  useKokoro?: boolean;
  /** Kokoro voice name (e.g. "af_heart", "af_sky", "am_michael") */
  voice?: string;
}

export async function speak(
  platform: Platform,
  text: string,
  opts: SpeakOptions = {}
): Promise<void> {
  const { macosRate = 175, windowsRate = 175, linuxSpeed = 160, useKokoro = false, voice = "af_heart" } = opts;

  switch (platform) {
    case "macos":
      speakMacos(text, macosRate);
      break;
    case "windows":
      speakWindows(text, windowsRate);
      break;
    case "linux":
      if (useKokoro) {
        // Map linuxSpeed (default 160) to Kokoro speed multiplier
        const kokoroSpeed = linuxSpeed / 160;
        await speakWithKokoro(text, kokoroSpeed, voice);
      } else {
        await speakLinux(text, linuxSpeed);
      }
      break;
  }
}

export function getLinuxTts(): string | null {
  return linuxTts;
}

export { initKokoro };
