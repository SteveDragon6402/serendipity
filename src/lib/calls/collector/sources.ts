import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { isAcceptedAudio } from "../audio";
import { inboxCdrPath, inboxRecordingsDir } from "../history/paths";
import { parseCdrCsv } from "./cdr";
import type { CdrRow } from "../history/types";
import type { RecordingFile } from "./match";

export type CollectorPull = {
  source: "scheduled-export" | "web-download" | "local-inbox";
  recordings: RecordingFile[];
  cdrRows: CdrRow[];
};

export type CollectorSource = {
  id: CollectorPull["source"];
  pull(): Promise<CollectorPull>;
};

function listRecordings(dir: string): RecordingFile[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => isAcceptedAudio(name, ""))
    .map((fileName) => ({ fileName, absolutePath: path.join(dir, fileName) }));
}

/** Clixxo scheduled export, or any folder drop of CDR CSV plus recordings. */
export function scheduledExportSource(): CollectorSource {
  return {
    id: "scheduled-export",
    async pull() {
      const recordings = listRecordings(inboxRecordingsDir());
      const cdrFile = inboxCdrPath();
      const cdrRows = existsSync(cdrFile) ? parseCdrCsv(readFileSync(cdrFile, "utf8")) : [];
      return { source: "scheduled-export", recordings, cdrRows };
    },
  };
}

/**
 * Unattended web download. URLs come only from env. No default Clixxo host,
 * no guessed credentials, and no probe of a PBX.
 */
export function webDownloadSource(): CollectorSource {
  return {
    id: "web-download",
    async pull() {
      const cdrUrl = process.env.CALL_COLLECTOR_WEB_CDR_URL?.trim();
      const indexUrl = process.env.CALL_COLLECTOR_WEB_RECORDINGS_INDEX_URL?.trim();
      if (!cdrUrl && !indexUrl) {
        throw new Error(
          "Web download is not configured. Set CALL_COLLECTOR_WEB_CDR_URL and/or CALL_COLLECTOR_WEB_RECORDINGS_INDEX_URL. No PBX was contacted."
        );
      }
      const headers: Record<string, string> = {};
      const user = process.env.CALL_COLLECTOR_WEB_USER?.trim();
      const password = process.env.CALL_COLLECTOR_WEB_PASSWORD?.trim();
      if (user && password) {
        headers.Authorization = `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
      }

      let cdrRows: CdrRow[] = [];
      if (cdrUrl) {
        const response = await fetch(cdrUrl, { headers });
        if (!response.ok) throw new Error(`CDR download failed (${response.status}).`);
        cdrRows = parseCdrCsv(await response.text());
      }

      const recordings: RecordingFile[] = [];
      if (indexUrl) {
        const response = await fetch(indexUrl, { headers });
        if (!response.ok) throw new Error(`Recording index download failed (${response.status}).`);
        const indexText = await response.text();
        const urls = extractRecordingUrls(indexText, indexUrl);
        const dest = inboxRecordingsDir();
        mkdirSync(dest, { recursive: true });
        for (const url of urls) {
          const fileRes = await fetch(url, { headers });
          if (!fileRes.ok) continue;
          const fileName = path.basename(new URL(url).pathname) || `recording-${recordings.length}.wav`;
          const absolutePath = path.join(dest, fileName);
          writeFileSync(absolutePath, Buffer.from(await fileRes.arrayBuffer()));
          recordings.push({ fileName, absolutePath });
        }
      }

      return { source: "web-download", recordings, cdrRows };
    },
  };
}

function extractRecordingUrls(indexText: string, base: string): string[] {
  const found = new Set<string>();
  const hrefs = indexText.match(/https?:\/\/[^\s"'<>]+/g) ?? [];
  for (const href of hrefs) {
    if (isAcceptedAudio(href, "")) found.add(href);
  }
  try {
    const parsed = JSON.parse(indexText) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { files?: unknown }).files)
        ? (parsed as { files: unknown[] }).files
        : [];
    for (const item of list) {
      if (typeof item === "string") found.add(new URL(item, base).toString());
      if (item && typeof item === "object" && "url" in item && typeof item.url === "string") {
        found.add(new URL(item.url, base).toString());
      }
    }
  } catch {
    // HTML or plain text index.
  }
  return [...found];
}

export function resolveCollectorSource(): CollectorSource {
  const mode = process.env.CALL_COLLECTOR_MODE?.trim() || "scheduled-export";
  if (mode === "web-download") return webDownloadSource();
  return scheduledExportSource();
}
