import { crc32 } from "zlib";
import type { ScorecardPeriodReport } from "./types";

function pdfEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLine(text: string, width = 90): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function directorLines(report: ScorecardPeriodReport): string[] {
  const d = report.director;
  const heading =
    report.kind === "daily"
      ? "IHR Guwahati director report — Daily"
      : report.kind === "weekly"
        ? "IHR Guwahati director report — Weekly"
        : "IHR Guwahati director report — Monthly";
  if (!d) {
    return [
      heading,
      `Period: ${report.period.label}`,
      `Calls: ${fmt(report.counts.totalCalls)}`,
    ];
  }
  const lines = [
    heading,
    `Period: ${d.period.label}`,
    `Window: ${d.period.startIst} to ${d.period.endIst}`,
    d.complete ? "Status: complete" : `Status: incomplete — ${d.incompleteReason ?? "unknown"}`,
    `Calls analysed: ${d.callsAnalysed}`,
    `Enquiries: ${d.enquiries}`,
    `New pregnancy/delivery: ${d.newPregnancyDelivery}`,
    `New vs returning: ${d.newCallers} / ${d.returningCallers}`,
    `Booked on call: ${d.booked}`,
    `Booking rate: ${d.bookingRate}`,
    `Handled well yes/partial/no: ${d.handledWell.yes}/${d.handledWell.partial}/${d.handledWell.no}`,
    `Follow-up needed: ${d.followUpNeeded}`,
    `Flagged for review: ${d.flaggedForReview}`,
    `Missed calls: ${d.missedCalls}`,
    `Missed returned: ${d.missedReturned}`,
  ];
  if (d.kind !== "daily") {
    lines.push(`IVF/fertility vs pregnancy/delivery: ${d.ivfFertility ?? "n/a"} / ${d.pregnancyDelivery ?? "n/a"}`);
    lines.push(`Attended: ${d.attended}`);
    if (d.notBookedReasons.length) {
      lines.push("Main reasons not booked:");
      for (const row of d.notBookedReasons) lines.push(`  ${row.reason}: ${row.count}`);
    }
  }
  if (d.kind === "monthly") {
    lines.push(`Show rate: ${d.showRate ?? "not available"}`);
  }
  if (d.previousPeriod) {
    lines.push(
      `Previous period ${d.previousPeriod.label}: ${d.previousPeriod.callsAnalysed} calls, booking rate ${d.previousPeriod.bookingRate}`
    );
  }
  if (d.commentary) lines.push(`Commentary: ${d.commentary}`);
  if (d.actions.length) {
    lines.push("Actions:");
    for (const action of d.actions) lines.push(`  ${action}`);
  }
  if (d.importantCalls.length) {
    lines.push("Important calls:");
    for (const line of d.importantCalls) lines.push(`  ${line}`);
  }
  lines.push("Granular call log and transcripts stay in stored history, not in this director report.");
  return lines;
}

/** High-level director report PDF. Not a list of every call. */
export function buildScorecardReportPdf(report: ScorecardPeriodReport): Buffer {
  const lines = directorLines(report);

  const contentLines = lines.flatMap((line) => wrapLine(line));
  const streamParts = ["BT", "/F1 11 Tf", "50 780 Td", "14 TL"];
  contentLines.forEach((line, index) => {
    if (index === 0) streamParts.push(`(${pdfEscape(line)}) Tj`);
    else streamParts.push(`T* (${pdfEscape(line)}) Tj`);
  });
  streamParts.push("ET");
  const stream = streamParts.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function fmt(value: number | null): string {
  return value === null ? "unavailable" : String(value);
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function colLetter(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function sheetXml(rows: string[][]): string {
  const body = rows
    .map((row, r) => {
      const cells = row
        .map((value, c) => {
          const ref = `${colLetter(c)}${r + 1}`;
          return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

function zipStore(files: { name: string; data: Buffer }[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const crc = crc32(file.data) >>> 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.data.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    const localFull = Buffer.concat([local, name, file.data]);
    locals.push(localFull);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.data.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, name]));
    offset += localFull.length;
  }
  const centralDir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDir.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralDir, end]);
}

/** XLSX extract of the same scorecard period report, plus call-log rows when present. */
export function buildScorecardReportXlsx(report: ScorecardPeriodReport): Buffer {
  const summary = directorLines(report).map((line) => [line]);
  const sheets: { name: string; rows: string[][] }[] = [{ name: "Director report", rows: summary }];

  const workbookSheets = sheets
    .map(
      (sheet, i) =>
        `<sheet name="${xmlEscape(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
    )
    .join("");
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("")}</Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("")}</Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

  const files = [
    { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rootRels, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(workbook, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(workbookRels, "utf8") },
    ...sheets.map((sheet, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      data: Buffer.from(sheetXml(sheet.rows), "utf8"),
    })),
  ];
  return zipStore(files);
}

export function attachmentFileName(report: ScorecardPeriodReport, ext: "pdf" | "xlsx"): string {
  const slug = report.period.label.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
  return `ihr-guwahati-${report.kind}-call-scorecard-${slug}.${ext}`;
}
