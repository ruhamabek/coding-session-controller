import { execSync } from "child_process";
import { Platform } from "./core.js";

 
const MACOS_EDITORS: string[] = [
  "zed", "zed-editor",
  "code",                        // VS Code
  "cursor",
  "nova",
  "xcode",
  "vim", "nvim",
  "emacs",
  "sublime_text", "subl",
  "fleet",
  "antigravity",
  "idea", "clion", "pycharm", "webstorm", "goland",
];

const WINDOWS_EDITORS: string[] = [
  "zed.exe", "zed-editor.exe",
  "code.exe",
  "cursor.exe",
  "nvim.exe", "vim.exe",
  "sublime_text.exe",
  "fleet.exe",
  "antigravity.exe",
  "idea64.exe", "clion64.exe", "pycharm64.exe", "webstorm64.exe",
  "notepad++.exe",
  "emacs.exe",
];

const LINUX_EDITORS: string[] = [
  "zed", "zed-editor",
  "code", "code-oss",
  "cursor",
  "nvim", "vim",
  "emacs",
  "subl", "sublime_text",
  "fleet",
  "antigravity",
  "idea", "clion", "pycharm", "webstorm", "goland",
  "kate", "helix", "hx",
];

export function defaultEditors(platform: Platform): string[] {
  if (platform === "macos") return MACOS_EDITORS;
  if (platform === "windows") return WINDOWS_EDITORS;
  return LINUX_EDITORS;
}

 
function listProcessesMacos(): string {
  try {
    return execSync("ps -eo comm=", { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

function listProcessesWindows(): string {
  try {
    return execSync("tasklist /fo csv /nh", { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

function listProcessesLinux(): string {
  try {
    return execSync("ps -eo comm", { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

 
/**
 * Returns the name of the first matching running editor, or null if none found.
 */
export function findRunningEditor(
  platform: Platform,
  editors: string[]
): string | null {
  let processList: string;

  if (platform === "macos") processList = listProcessesMacos();
  else if (platform === "windows") processList = listProcessesWindows();
  else processList = listProcessesLinux();

  const lower = processList.toLowerCase();

  for (const editor of editors) {
    if (lower.includes(editor.toLowerCase())) {
      return editor;
    }
  }

  return null;
}
