import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const ACCEPTED_EXTENSIONS = [
  ".wav",
  ".mp3",
  ".m4a",
  ".aac",
  ".ogg",
  ".opus",
  ".flac",
  ".webm",
  ".wma",
  ".amr",
  ".aiff",
  ".aif",
  ".mp4",
] as const;

export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 200 * 1024 * 1024;
export const REST_MAX_SECONDS = 30;

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : "";
}

export function isAcceptedAudio(fileName: string, mimeType: string): boolean {
  const ext = extensionOf(fileName);
  if ((ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) return true;
  return mimeType.startsWith("audio/") || mimeType === "video/mp4" || mimeType === "video/webm";
}

export function safeStoredName(index: number, originalName: string): string {
  const ext = extensionOf(originalName) || ".wav";
  return `call-${index}${ext}`;
}

export async function probeDurationSeconds(filePath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { timeout: 15000 }
    );
    const value = Number.parseFloat(stdout.trim());
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}
