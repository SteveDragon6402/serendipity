import type { CallDirection, CdrRow } from "../history/types";

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (ch === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function headerKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function pick(row: Record<string, string>, names: string[]): string | null {
  for (const name of names) {
    const value = row[name];
    if (value) return value;
  }
  return null;
}

function parseDirection(value: string | null): CallDirection {
  const raw = (value ?? "").toLowerCase();
  if (raw.includes("out")) return "outbound";
  if (raw.includes("in")) return "inbound";
  return "unknown";
}

/** Treat naive timestamps as IST. */
export function parseCdrTime(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(raw)) {
    const t = Date.parse(raw);
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  }
  const normalised = raw.replace(" ", "T");
  const t = Date.parse(`${normalised}+05:30`);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

export function parseCdrCsv(text: string): CdrRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map(headerKey);
  const rows: CdrRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, i) => {
      row[header] = cells[i] ?? "";
    });
    const started =
      parseCdrTime(pick(row, ["start", "starttime", "datetime", "calldate", "time"]) ?? "") ??
      null;
    if (!started) continue;
    const durationRaw = pick(row, ["duration", "billsec", "talktime", "seconds"]);
    const duration = durationRaw != null && durationRaw !== "" ? Number(durationRaw) : null;
    rows.push({
      id: pick(row, ["uniqueid", "callid", "id", "cdrid"]) || `cdr-${started}-${rows.length}`,
      startedAt: started,
      durationSeconds: duration != null && Number.isFinite(duration) ? duration : null,
      direction: parseDirection(pick(row, ["direction", "calltype", "type"])),
      source: pick(row, ["src", "source", "caller", "from", "clid"]),
      destination: pick(row, ["dst", "destination", "called", "to"]),
      extension: pick(row, ["extension", "ext", "channel"]),
      disposition: pick(row, ["disposition", "status", "outcome"]),
      recordingHint: pick(row, ["recording", "recordingfile", "file", "filename"]),
    });
  }
  return rows;
}

export function isMissedDisposition(disposition: string | null): boolean {
  const raw = (disposition ?? "").toLowerCase();
  return (
    raw.includes("no answer") ||
    raw.includes("noanswer") ||
    raw.includes("missed") ||
    raw.includes("busy") ||
    raw.includes("failed") ||
    raw.includes("abandon")
  );
}
