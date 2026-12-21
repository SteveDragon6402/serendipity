import path from "path";

export function callRecordsRoot(): string {
  return process.env.CALL_RECORDS_DIR?.trim() || path.join(process.cwd(), "data", "call-records");
}

export function historyPath(): string {
  return path.join(callRecordsRoot(), "history.jsonl");
}

export function collectorRunsPath(): string {
  return path.join(callRecordsRoot(), "collector-runs.json");
}

export function transcriptsDir(): string {
  return path.join(callRecordsRoot(), "transcripts");
}

export function recordingsDir(): string {
  return path.join(callRecordsRoot(), "recordings");
}

export function exportsDir(): string {
  return path.join(callRecordsRoot(), "exports");
}

export function reportsDir(): string {
  return path.join(callRecordsRoot(), "reports");
}

export function inboxRecordingsDir(): string {
  return (
    process.env.CALL_COLLECTOR_RECORDINGS_DIR?.trim() ||
    path.join(callRecordsRoot(), "inbox", "recordings")
  );
}

export function inboxCdrPath(): string {
  return (
    process.env.CALL_COLLECTOR_CDR_PATH?.trim() ||
    path.join(callRecordsRoot(), "inbox", "cdr", "export.csv")
  );
}
