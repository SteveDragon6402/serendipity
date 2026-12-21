import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { CALL_LOG_HEADERS, type CollectorRun, type StoredCall } from "./types";
import {
  callRecordsRoot,
  collectorRunsPath,
  exportsDir,
  historyPath,
  reportsDir,
} from "./paths";
import { normalizePhone } from "./phone";

function ensureRoot(): void {
  mkdirSync(callRecordsRoot(), { recursive: true });
}

export function readCallHistory(): StoredCall[] {
  const file = historyPath();
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as StoredCall);
}

export function writeCallHistory(calls: StoredCall[]): void {
  ensureRoot();
  const body = calls.map((call) => JSON.stringify(call)).join("\n");
  writeFileSync(historyPath(), body ? `${body}\n` : "");
}

export function upsertCalls(incoming: StoredCall[]): StoredCall[] {
  const current = readCallHistory();
  const byId = new Map(current.map((call) => [call.id, call]));
  for (const call of incoming) byId.set(call.id, call);
  const next = [...byId.values()].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  writeCallHistory(next);
  return next;
}

export function callsInWindow(startIso: string, endIso: string, calls = readCallHistory()): StoredCall[] {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  return calls.filter((call) => {
    const t = Date.parse(call.startedAt);
    return Number.isFinite(t) && t >= start && t < end;
  });
}

export function readCollectorRuns(): CollectorRun[] {
  const file = collectorRunsPath();
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { runs?: CollectorRun[] };
    return Array.isArray(parsed.runs) ? parsed.runs : [];
  } catch {
    return [];
  }
}

export function appendCollectorRun(run: CollectorRun): void {
  ensureRoot();
  const runs = readCollectorRuns();
  runs.push(run);
  writeFileSync(collectorRunsPath(), JSON.stringify({ runs: runs.slice(-200) }, null, 2));
}

export function successfulRunCovering(startIso: string, endIso: string): CollectorRun | null {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  return (
    [...readCollectorRuns()]
      .reverse()
      .find((run) => {
        if (!run.ok) return false;
        const runStart = Date.parse(run.windowStartIst);
        const runEnd = Date.parse(run.windowEndIst);
        return runStart <= start && runEnd >= end;
      }) ?? null
  );
}

export function findCallsByPhone(phone: string): StoredCall[] {
  const needle = normalizePhone(phone);
  if (!needle) return [];
  return readCallHistory()
    .filter((call) => normalizePhone(call.callerNumber) === needle)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function writePeriodExport(kind: string, label: string, calls: StoredCall[]): string {
  mkdirSync(exportsDir(), { recursive: true });
  const slug = label.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
  const file = path.join(exportsDir(), `call-log-${kind}-${slug}.csv`);
  const rows = [
    CALL_LOG_HEADERS.join(","),
    ...calls.map((call) =>
      CALL_LOG_HEADERS.map((header) => csvCell(call[header as keyof StoredCall])).join(",")
    ),
  ];
  writeFileSync(file, `${rows.join("\n")}\n`);
  writeFileSync(path.join(exportsDir(), "call-log-latest-period.csv"), `${rows.join("\n")}\n`);
  return file;
}

export function writePeriodReportJson(kind: string, report: unknown): string {
  mkdirSync(reportsDir(), { recursive: true });
  const file = path.join(reportsDir(), `${kind}-latest.json`);
  writeFileSync(file, JSON.stringify(report, null, 2));
  return file;
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}
