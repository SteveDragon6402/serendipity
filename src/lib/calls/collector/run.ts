import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { isSarvamConfigured } from "../config";
import { processCallFiles } from "../pipeline";
import type { CallResult } from "../types";
import { previousClosedHospitalDay } from "../reports/period";
import {
  appendCollectorRun,
  readCallHistory,
  upsertCalls,
} from "../history/store";
import { recordingsDir, transcriptsDir } from "../history/paths";
import type { CollectorRun, StoredCall } from "../history/types";
import { isMissedDisposition } from "./cdr";
import { matchRecordingsToCdr } from "./match";
import { resolveCollectorSource, type CollectorSource } from "./sources";
import { normalizePhone } from "../history/phone";

function blankCall(partial: Partial<StoredCall> & Pick<StoredCall, "id" | "startedAt">): StoredCall {
  return {
    endedAt: null,
    direction: "unknown",
    durationSeconds: null,
    extension: null,
    receptionist: null,
    callerNumber: null,
    callerName: null,
    disposition: null,
    missed: false,
    missedReturned: null,
    recordingPath: null,
    transcriptPath: null,
    cdrId: null,
    category: null,
    patientType: "unknown",
    careLine: "unknown",
    bookedOnCall: null,
    handledWell: null,
    followUpNeeded: null,
    flaggedForReview: false,
    attended: null,
    notBookedReason: null,
    rotaFlag: "unverified",
    summary: null,
    outcome: null,
    analysisPending: false,
    source: "collector",
    ...partial,
  };
}

async function analyseRecording(filePath: string, fileName: string): Promise<CallResult | null> {
  if (!isSarvamConfigured()) return null;
  if (process.env.CALL_COLLECTOR_ANALYSE === "false") return null;
  const bytes = readFileSync(filePath);
  let result: CallResult | null = null;
  await processCallFiles([{ name: fileName, bytes }], (event) => {
    if (event.type === "result") result = event.result;
  });
  return result;
}

export async function runCollector(options?: {
  source?: CollectorSource;
  now?: Date;
}): Promise<CollectorRun> {
  const now = options?.now ?? new Date();
  const period = previousClosedHospitalDay(now);
  const startedAt = new Date().toISOString();
  const source = options?.source ?? resolveCollectorSource();
  mkdirSync(recordingsDir(), { recursive: true });
  mkdirSync(transcriptsDir(), { recursive: true });

  try {
    const pulled = await source.pull();
    const windowCdr = pulled.cdrRows.filter((row) => {
      const t = Date.parse(row.startedAt);
      return t >= Date.parse(period.startIst) && t < Date.parse(period.endIst);
    });
    const matched = matchRecordingsToCdr(pulled.recordings, windowCdr);
    const stored: StoredCall[] = [];
    let analysed = 0;

    for (const pair of matched.pairs) {
      const dest = path.join(recordingsDir(), pair.recording.fileName);
      copyFileSync(pair.recording.absolutePath, dest);
      const missed = isMissedDisposition(pair.cdr.disposition);
      let transcriptPath: string | null = null;
      let summary: string | null = null;
      let outcome: string | null = null;
      let analysisPending = !missed;
      if (!missed) {
        const analysis = await analyseRecording(dest, pair.recording.fileName);
        if (analysis) {
          transcriptPath = path.join(transcriptsDir(), `${pair.cdr.id}.txt`);
          writeFileSync(
            transcriptPath,
            analysis.englishTranscript || analysis.transcript
          );
          summary = analysis.analysis.summary;
          outcome = analysis.analysis.likelyOutcome;
          analysisPending = false;
          analysed += 1;
        }
      }
      stored.push(
        blankCall({
          id: pair.cdr.id,
          startedAt: pair.cdr.startedAt,
          direction: pair.cdr.direction,
          durationSeconds: pair.cdr.durationSeconds,
          extension: pair.cdr.extension,
          callerNumber: normalizePhone(pair.cdr.source) || normalizePhone(pair.cdr.destination),
          disposition: pair.cdr.disposition,
          missed,
          recordingPath: dest,
          transcriptPath,
          cdrId: pair.cdr.id,
          summary,
          outcome,
          analysisPending,
          source: "collector",
        })
      );
    }

    for (const cdr of matched.unmatchedCdr) {
      const missed = isMissedDisposition(cdr.disposition);
      stored.push(
        blankCall({
          id: cdr.id,
          startedAt: cdr.startedAt,
          direction: cdr.direction,
          durationSeconds: cdr.durationSeconds,
          extension: cdr.extension,
          callerNumber: normalizePhone(cdr.source) || normalizePhone(cdr.destination),
          disposition: cdr.disposition,
          missed,
          cdrId: cdr.id,
          analysisPending: false,
          source: "cdr",
        })
      );
    }

    markMissedReturned(stored, readCallHistory());
    upsertCalls(stored);

    const run: CollectorRun = {
      id: `run_${Date.now()}`,
      startedAt,
      finishedAt: new Date().toISOString(),
      source: pulled.source,
      windowStartIst: period.startIst,
      windowEndIst: period.endIst,
      recordingsFound: pulled.recordings.length,
      cdrRows: windowCdr.length,
      matched: matched.pairs.length,
      stored: stored.length,
      analysed,
      missedLogged: stored.filter((call) => call.missed).length,
      unmatchedRecordings: matched.unmatchedRecordings.map((row) => row.fileName),
      unmatchedCdr: matched.unmatchedCdr.map((row) => row.id),
      ok: true,
      error: null,
    };
    appendCollectorRun(run);
    return run;
  } catch (error) {
    const run: CollectorRun = {
      id: `run_${Date.now()}`,
      startedAt,
      finishedAt: new Date().toISOString(),
      source: source.id,
      windowStartIst: period.startIst,
      windowEndIst: period.endIst,
      recordingsFound: 0,
      cdrRows: 0,
      matched: 0,
      stored: 0,
      analysed: 0,
      missedLogged: 0,
      unmatchedRecordings: [],
      unmatchedCdr: [],
      ok: false,
      error: error instanceof Error ? error.message : "Collector failed",
    };
    appendCollectorRun(run);
    return run;
  }
}

function markMissedReturned(incoming: StoredCall[], existing: StoredCall[]): void {
  const all = [...existing, ...incoming];
  for (const call of incoming) {
    if (!call.missed || !call.callerNumber) {
      call.missedReturned = call.missed ? false : null;
      continue;
    }
    const later = all.find(
      (other) =>
        other.id !== call.id &&
        other.direction === "outbound" &&
        other.callerNumber === call.callerNumber &&
        Date.parse(other.startedAt) > Date.parse(call.startedAt)
    );
    call.missedReturned = Boolean(later);
  }
}
