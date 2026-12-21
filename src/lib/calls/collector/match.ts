import path from "path";
import type { CdrRow } from "../history/types";
import { normalizePhone } from "../history/phone";

export type RecordingFile = {
  fileName: string;
  absolutePath: string;
};

const MATCH_WINDOW_MS = 3 * 60 * 1000;

export function matchRecordingsToCdr(
  recordings: RecordingFile[],
  cdrRows: CdrRow[]
): {
  pairs: { recording: RecordingFile; cdr: CdrRow }[];
  unmatchedRecordings: RecordingFile[];
  unmatchedCdr: CdrRow[];
} {
  const usedCdr = new Set<string>();
  const usedRec = new Set<string>();
  const pairs: { recording: RecordingFile; cdr: CdrRow }[] = [];

  for (const recording of recordings) {
    const byHint = cdrRows.find((row) => {
      if (usedCdr.has(row.id)) return false;
      if (row.recordingHint && recording.fileName.includes(path.basename(row.recordingHint))) {
        return true;
      }
      return recording.fileName.includes(row.id);
    });
    if (byHint) {
      pairs.push({ recording, cdr: byHint });
      usedCdr.add(byHint.id);
      usedRec.add(recording.absolutePath);
    }
  }

  for (const recording of recordings) {
    if (usedRec.has(recording.absolutePath)) continue;
    const stamp = timeFromFileName(recording.fileName);
    if (!stamp) continue;
    const candidate = cdrRows.find((row) => {
      if (usedCdr.has(row.id)) return false;
      const delta = Math.abs(Date.parse(row.startedAt) - stamp);
      if (delta > MATCH_WINDOW_MS) return false;
      const number = normalizePhone(row.source) || normalizePhone(row.destination);
      if (number && recording.fileName.replace(/\D/g, "").includes(number.slice(-10))) return true;
      if (row.extension && recording.fileName.includes(row.extension)) return true;
      return delta <= 60_000;
    });
    if (candidate) {
      pairs.push({ recording, cdr: candidate });
      usedCdr.add(candidate.id);
      usedRec.add(recording.absolutePath);
    }
  }

  return {
    pairs,
    unmatchedRecordings: recordings.filter((row) => !usedRec.has(row.absolutePath)),
    unmatchedCdr: cdrRows.filter((row) => !usedCdr.has(row.id)),
  };
}

function timeFromFileName(fileName: string): number | null {
  const match = fileName.match(/(20\d{2})[-_]?(\d{2})[-_]?(\d{2})[-_T]?(\d{2})[-_]?(\d{2})[-_]?(\d{2})?/);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] ?? "00"}+05:30`;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}
