import { crc32 } from "zlib";
import type { ReportKind, ScorecardPeriodReport } from "./types";
import type { DirectorPeriodReport } from "./director";

export type ScorecardPdfOptions = {
  /** Print a MOCK DATA banner. Real reports leave this unset. */
  mockData?: boolean;
};

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM = 52;

const NAVY = [0.11, 0.17, 0.29];
const INK = [0.13, 0.15, 0.18];
const MUTED = [0.35, 0.39, 0.45];
const RULE = [0.78, 0.81, 0.84];
const TILE = [0.945, 0.953, 0.965];
const ALT = [0.965, 0.971, 0.978];
const HEADER_BG = [0.9, 0.92, 0.94];
const WHITE = [1, 1, 1];
const MOCK = [0.62, 0.14, 0.15];
const WARN_BG = [0.984, 0.949, 0.886];
const WARN_INK = [0.42, 0.28, 0.08];

const HELVETICA = new Array<number>(128).fill(500);
function setWidths(chars: string, width: number): void {
  for (const ch of chars) HELVETICA[ch.charCodeAt(0)] = width;
}
setWidths(" ", 278);
setWidths("!", 278);
setWidths('"', 355);
setWidths("#$", 556);
setWidths("%", 889);
setWidths("&", 667);
setWidths("'", 191);
setWidths("()", 333);
setWidths("*", 389);
setWidths("+", 584);
setWidths(",", 278);
setWidths("-", 333);
setWidths(".", 278);
setWidths("/", 278);
setWidths("0123456789", 556);
setWidths(":", 278);
setWidths(";", 278);
setWidths("<=>", 584);
setWidths("?", 556);
setWidths("@", 1015);
setWidths("AB", 667);
setWidths("C", 722);
setWidths("D", 722);
setWidths("E", 667);
setWidths("F", 611);
setWidths("G", 778);
setWidths("H", 722);
setWidths("I", 278);
setWidths("J", 500);
setWidths("K", 667);
setWidths("L", 556);
setWidths("M", 833);
setWidths("N", 722);
setWidths("O", 778);
setWidths("P", 667);
setWidths("Q", 778);
setWidths("R", 722);
setWidths("S", 667);
setWidths("T", 611);
setWidths("U", 722);
setWidths("V", 667);
setWidths("W", 944);
setWidths("X", 667);
setWidths("Y", 667);
setWidths("Z", 611);
setWidths("[\\]", 278);
setWidths("^", 469);
setWidths("_", 556);
setWidths("`", 333);
setWidths("ab", 556);
setWidths("c", 500);
setWidths("d", 556);
setWidths("e", 556);
setWidths("f", 278);
setWidths("g", 556);
setWidths("h", 556);
setWidths("i", 222);
setWidths("j", 222);
setWidths("k", 500);
setWidths("l", 222);
setWidths("m", 833);
setWidths("n", 556);
setWidths("o", 556);
setWidths("p", 556);
setWidths("q", 556);
setWidths("r", 333);
setWidths("s", 500);
setWidths("t", 278);
setWidths("u", 556);
setWidths("v", 500);
setWidths("w", 722);
setWidths("x", 500);
setWidths("y", 500);
setWidths("z", 500);
setWidths("{", 334);
setWidths("|", 260);
setWidths("}", 334);
setWidths("~", 584);

function num(value: number): string {
  return (Math.round(value * 100) / 100).toString();
}

function rgb(color: number[]): string {
  return color.map((channel) => channel.toFixed(3)).join(" ");
}

/** WinAnsi Helvetica cannot encode an en dash. Keep report text in ASCII. */
function toPdfText(value: string): string {
  const ascii = value
    .replace(/\u2013|\u2014|\u2212/g, "-")
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7E]/g, "");
  return ascii.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function textWidth(value: string, size: number, bold = false): number {
  let units = 0;
  for (let i = 0; i < value.length; i++) {
    units += HELVETICA[value.charCodeAt(i)] ?? 500;
  }
  return (units / 1000) * size * (bold ? 1.08 : 1.03);
}

function wrapParagraph(value: string, maxWidth: number, size: number, bold: boolean): string[] {
  const words = value.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let current = "";
  const pushLongWord = (word: string) => {
    let chunk = "";
    for (const ch of word) {
      const trial = chunk + ch;
      if (chunk && textWidth(trial, size, bold) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = trial;
      }
    }
    current = chunk;
  };
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (textWidth(next, size, bold) <= maxWidth) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    if (textWidth(word, size, bold) > maxWidth) pushLongWord(word);
    else current = word;
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function wrapText(value: string, maxWidth: number, size: number, bold = false): string[] {
  const lines = value.split("\n").flatMap((part) => wrapParagraph(part, maxWidth, size, bold));
  return lines.length ? lines : [""];
}

function displayRate(rate: string): string {
  return rate === "n/a" ? "not available" : rate;
}

function callerCell(callerType: string): string {
  const comma = callerType.indexOf(", ");
  if (comma < 0) return callerType;
  return `${callerType.slice(0, comma)}\n${callerType.slice(comma + 2)}`;
}

function reportTitle(kind: ReportKind): string {
  if (kind === "daily") return "Daily call report";
  if (kind === "weekly") return "Weekly call report";
  return "Monthly call report";
}

function mockRequested(options?: ScorecardPdfOptions): boolean {
  if (options?.mockData === true) return true;
  if (options?.mockData === false) return false;
  const flag = (process.env.DIRECTOR_REPORT_MOCK_DATA ?? "").trim().toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

type Align = "left" | "right";

class ReportPdf {
  private pages: string[][] = [[]];
  private y = PAGE_H - 36;
  private pendingTitle: string | null = null;
  private bodyOnPage = false;
  /** Daily reports have no comparison block, so tiles and page-two sections use the spare height. */
  private roomy = false;
  private readonly mock: boolean;
  private readonly title: string;
  private readonly periodLabel: string;

  constructor(title: string, periodLabel: string, mock: boolean, incomplete: string | null) {
    this.title = title;
    this.periodLabel = periodLabel;
    this.mock = mock;
    this.drawFirstHeader(incomplete);
  }

  private ops(): string[] {
    return this.pages[this.pages.length - 1]!;
  }

  private cmd(value: string): void {
    this.ops().push(value);
  }

  private filledRect(x: number, y: number, w: number, h: number, color: number[]): void {
    this.cmd(`${rgb(color)} rg`);
    this.cmd(`${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`);
  }

  private hline(y: number, color = RULE): void {
    this.cmd(`${rgb(color)} RG`);
    this.cmd("0.7 w");
    this.cmd(`${num(MARGIN_X)} ${num(y)} m ${num(MARGIN_X + CONTENT_W)} ${num(y)} l S`);
  }

  private textAt(
    x: number,
    baseline: number,
    size: number,
    font: "F1" | "F2",
    color: number[],
    value: string
  ): void {
    if (!value) return;
    this.cmd(`${rgb(color)} rg`);
    this.cmd(
      `BT /${font} ${num(size)} Tf 1 0 0 1 ${num(x)} ${num(baseline)} Tm (${toPdfText(value)}) Tj ET`
    );
  }

  private newPage(): void {
    this.pages.push([]);
    this.bodyOnPage = false;
    this.drawRunningHeader();
  }

  /** Daily has no previous-period block, so use the spare height instead of leaving a gap. */
  setRoomy(roomy: boolean): void {
    this.roomy = roomy;
  }

  /** Start a new page when this one already holds a section, so the next block is not stranded under a short page. */
  breakPage(): void {
    if (!this.bodyOnPage || this.pages.length !== 1) return;
    this.newPage();
  }

  private ensure(height: number): void {
    if (this.y - height < BOTTOM) this.newPage();
  }

  private drawRunningHeader(): void {
    this.filledRect(0, PAGE_H - 6, PAGE_W, 6, this.mock ? MOCK : NAVY);
    const baseline = PAGE_H - 26;
    this.textAt(MARGIN_X, baseline, 11, "F2", NAVY, "IHR Guwahati");
    const titleWidth = textWidth(this.title, 11, true);
    this.textAt(PAGE_W - MARGIN_X - titleWidth, baseline, 11, "F2", NAVY, this.title);
    this.textAt(MARGIN_X, baseline - 16, 11, "F1", MUTED, this.periodLabel);
    this.hline(baseline - 26);
    this.y = baseline - 42;
  }

  private drawFirstHeader(incomplete: string | null): void {
    if (this.mock) {
      this.filledRect(0, PAGE_H - 34, PAGE_W, 34, MOCK);
      const banner = "MOCK DATA";
      const width = textWidth(banner, 13, true);
      this.textAt((PAGE_W - width) / 2, PAGE_H - 22, 13, "F2", WHITE, banner);
      this.y = PAGE_H - 56;
    } else {
      this.filledRect(0, PAGE_H - 8, PAGE_W, 8, NAVY);
      this.y = PAGE_H - 36;
    }
    this.line(this.titleHospital(), 20, "F2", NAVY, 26);
    this.line(this.title, 14, "F2", INK, 20);
    this.line(this.periodLabel, 12, "F1", MUTED, 17);
    if (incomplete) {
      this.y -= 12;
      this.notice(incomplete);
    }
    this.y -= 16;
  }

  private titleHospital(): string {
    return "IHR Guwahati";
  }

  private line(value: string, size: number, font: "F1" | "F2", color: number[], leading: number): void {
    this.ensure(leading);
    const baseline = this.y - size * 0.8;
    this.textAt(MARGIN_X, baseline, size, font, color, value);
    this.y -= leading;
    this.bodyOnPage = true;
  }

  private notice(message: string): void {
    const size = 11;
    const leading = 15;
    const pad = 10;
    const lines = wrapText(message, CONTENT_W - pad * 2 - 8, size, false);
    const height = lines.length * leading + pad * 2;
    this.ensure(height);
    const top = this.y;
    const bottom = top - height;
    this.filledRect(MARGIN_X, bottom, CONTENT_W, height, WARN_BG);
    this.filledRect(MARGIN_X, bottom, 4, height, WARN_INK);
    let cursor = top - pad;
    for (const row of lines) {
      this.textAt(MARGIN_X + pad + 6, cursor - size * 0.8, size, "F1", WARN_INK, row);
      cursor -= leading;
    }
    this.y = bottom;
    this.bodyOnPage = true;
  }

  section(title: string): void {
    this.pendingTitle = title;
  }

  /** Draw a queued heading on this page when the following block fits, otherwise on the next page. */
  private consumeSection(contentHeight: number): void {
    if (!this.pendingTitle) return;
    const title = this.pendingTitle;
    this.pendingTitle = null;
    const heading = 32;
    const keep = Math.min(Math.max(contentHeight, 28), 220);
    if (this.y - (heading + keep) < BOTTOM) this.newPage();
    const extra = this.roomy && this.pages.length > 1 ? 28 : 0;
    this.y -= 8 + extra;
    const baseline = this.y - 11;
    this.textAt(MARGIN_X, baseline, 12, "F2", NAVY, title);
    this.y = baseline - 6;
    this.hline(this.y, NAVY);
    this.y -= 8;
    this.bodyOnPage = true;
  }

  paragraph(value: string, color = INK): void {
    const size = 11;
    const leading = 16;
    const lines = wrapText(value, CONTENT_W, size, false);
    this.consumeSection(lines.length * leading);
    for (const row of lines) {
      this.ensure(leading);
      const baseline = this.y - size * 0.8;
      this.textAt(MARGIN_X, baseline, size, "F1", color, row);
      this.y = baseline - (leading - size * 0.8);
    }
  }

  gap(amount: number): void {
    this.y -= amount;
  }

  tiles(items: { label: string; value: string }[]): void {
    const gap = this.roomy ? 8 : 6;
    const tileW = (CONTENT_W - gap) / 2;
    const tileH = this.roomy ? 76 : 52;
    this.consumeSection(Math.ceil(items.length / 2) * (tileH + gap));
    for (let index = 0; index < items.length; index += 2) {
      this.ensure(tileH + gap);
      const top = this.y;
      const bottom = top - tileH;
      for (const [col, item] of items.slice(index, index + 2).entries()) {
        const x = MARGIN_X + col * (tileW + gap);
        this.filledRect(x, bottom, tileW, tileH, TILE);
        this.filledRect(x, bottom, 4, tileH, NAVY);
        const long = item.value.length > 6;
        const valueSize = long ? 12 : 18;
        const valueAt = this.roomy ? bottom + (long ? 40 : 44) : bottom + (long ? 24 : 22);
        const labelAt = this.roomy ? bottom + 16 : bottom + 8;
        this.textAt(x + 14, valueAt, valueSize, "F2", NAVY, item.value);
        this.textAt(x + 14, labelAt, 11, "F1", MUTED, item.label);
      }
      this.y = bottom - gap;
    }
  }

  bullets(items: string[]): void {
    const size = 11;
    const leading = 16;
    const height = items.reduce((total, item) => {
      const lines = wrapText(item, CONTENT_W - 18, size, false);
      return total + lines.length * leading + 4;
    }, 0);
    this.consumeSection(height);
    for (const item of items) {
      const lines = wrapText(item, CONTENT_W - 18, size, false);
      this.ensure(lines.length * leading + 6);
      const firstBaseline = this.y - size * 0.8;
      this.filledRect(MARGIN_X, firstBaseline + 2, 5, 5, NAVY);
      for (const row of lines) {
        const baseline = this.y - size * 0.8;
        this.textAt(MARGIN_X + 16, baseline, size, "F1", INK, row);
        this.y = baseline - (leading - size * 0.8);
      }
      this.y -= 4;
    }
  }

  table(
    headers: string[],
    rows: string[][],
    widths: number[],
    options?: { fontSize?: number; headerDark?: boolean; align?: Align[] }
  ): void {
    const fontSize = options?.fontSize ?? 11;
    const leading = Math.max(13, fontSize + 3);
    const padX = 6;
    const padY = 4;
    const sum = widths.reduce((total, width) => total + width, 0) || 1;
    const cols = widths.map((width) => (width / sum) * CONTENT_W);
    const align = options?.align ?? headers.map(() => "left" as Align);
    const headerDark = options?.headerDark ?? false;

    const measure = (cells: string[], bold: boolean) => {
      const wrapped = cells.map((cell, index) =>
        wrapText(cell || "", Math.max(12, cols[index]! - padX * 2), fontSize, bold)
      );
      const lineCount = Math.max(1, ...wrapped.map((lines) => lines.length));
      return { wrapped, height: lineCount * leading + padY * 2 };
    };

    const headerHeight = measure(headers, true).height;
    const rowHeights = rows.map((row) => measure(row, false).height);
    const totalHeight = headerHeight + rowHeights.reduce((total, height) => total + height, 0);
    this.consumeSection(totalHeight);

    const paint = (cells: string[], bold: boolean, fill: number[] | null, color: number[], header: boolean) => {
      const measured = measure(cells, bold);
      if (this.y - measured.height < BOTTOM) {
        this.newPage();
        if (!header) paint(headers, true, headerDark ? NAVY : HEADER_BG, headerDark ? WHITE : NAVY, true);
      }
      const top = this.y;
      const bottom = top - measured.height;
      if (fill) this.filledRect(MARGIN_X, bottom, CONTENT_W, measured.height, fill);
      let x = MARGIN_X;
      measured.wrapped.forEach((lines, index) => {
        let lineTop = top - padY;
        for (const row of lines) {
          const baseline = lineTop - fontSize * 0.78;
          const width = textWidth(row, fontSize, bold);
          const textX = align[index] === "right" ? x + cols[index]! - padX - width : x + padX;
          this.textAt(textX, baseline, fontSize, bold ? "F2" : "F1", color, row);
          lineTop -= leading;
        }
        x += cols[index]!;
      });
      this.hline(bottom);
      this.y = bottom;
    };

    paint(headers, true, headerDark ? NAVY : HEADER_BG, headerDark ? WHITE : NAVY, true);
    rows.forEach((row, index) => {
      paint(row, false, index % 2 === 1 ? ALT : WHITE, INK, false);
    });
  }

  finish(): Buffer {
    const total = this.pages.length;
    const streams = this.pages.map((ops, index) => this.withFooter(ops, index + 1, total).join("\n"));
    return encodePdf(streams);
  }

  private withFooter(ops: string[], page: number, total: number): string[] {
    const footer = [
      `${rgb(RULE)} RG`,
      "0.7 w",
      `${num(MARGIN_X)} 40 m ${num(PAGE_W - MARGIN_X)} 40 l S`,
      `${rgb(MUTED)} rg`,
      `BT /F1 10 Tf 1 0 0 1 ${num(MARGIN_X)} 24 Tm (${toPdfText("IHR Guwahati")}) Tj ET`,
    ];
    if (this.mock) {
      const banner = "MOCK DATA";
      const width = textWidth(banner, 10, true);
      footer.push(`${rgb(MOCK)} rg`);
      footer.push(
        `BT /F2 10 Tf 1 0 0 1 ${num((PAGE_W - width) / 2)} 24 Tm (${toPdfText(banner)}) Tj ET`
      );
    }
    const pageLabel = `Page ${page} of ${total}`;
    const pageWidth = textWidth(pageLabel, 10, false);
    footer.push(`${rgb(MUTED)} rg`);
    footer.push(
      `BT /F1 10 Tf 1 0 0 1 ${num(PAGE_W - MARGIN_X - pageWidth)} 24 Tm (${toPdfText(pageLabel)}) Tj ET`
    );
    return [...ops, ...footer];
  }
}

function serviceRows(director: DirectorPeriodReport): string[][] {
  const rows = director.serviceSections.map((section) => [
    section.label,
    String(section.calls),
    String(section.booked),
    section.calls === 0 ? "n/a" : section.bookingRate,
  ]);
  rows.push(["Missed, no category", String(director.missedNoCategory), "-", "-"]);
  return rows;
}

function otherFigureRows(director: DirectorPeriodReport): string[][] {
  const rows: string[][] = [
    ["New callers", String(director.newCallers)],
    ["Returning callers", String(director.returningCallers)],
    ["New pregnancy/delivery", String(director.newPregnancyDelivery)],
    [
      "Handled well",
      `${director.handledWell.yes} yes, ${director.handledWell.partial} partial, ${director.handledWell.no} no`,
    ],
  ];
  if (director.kind !== "daily") rows.push(["Attended", String(director.attended)]);
  if (director.kind === "monthly") rows.push(["Show rate", director.showRate ?? "not available"]);
  rows.push(["Missed calls returned", String(director.missedReturned)]);
  return rows;
}

function renderDirector(pdf: ReportPdf, director: DirectorPeriodReport): void {
  pdf.setRoomy(director.previousPeriod === null);
  pdf.section("Executive summary");
  pdf.paragraph(director.commentary || "There is no summary for this period.");

  pdf.section("Key figures");
  pdf.tiles([
    { label: "Calls", value: String(director.callsAnalysed) },
    { label: "Enquiries", value: String(director.enquiries) },
    { label: "Booked", value: String(director.booked) },
    { label: "Booking rate", value: displayRate(director.bookingRate) },
    { label: "Follow-ups", value: String(director.followUpNeeded) },
    { label: "Flagged", value: String(director.flaggedForReview) },
    { label: "Missed", value: String(director.missedCalls) },
  ]);

  pdf.section("Calls by service");
  pdf.table(
    ["Service", "Calls", "Booked", "Booking rate"],
    serviceRows(director),
    [235, 80, 80, 120],
    { align: ["left", "right", "right", "right"] }
  );

  if (director.previousPeriod) {
    pdf.section("Performance against the previous period");
    pdf.table(
      ["Figure", "This period", "Previous period"],
      [
        ["Calls analysed", String(director.callsAnalysed), String(director.previousPeriod.callsAnalysed)],
        ["Booked", String(director.booked), String(director.previousPeriod.booked)],
        ["Booking rate", displayRate(director.bookingRate), displayRate(director.previousPeriod.bookingRate)],
      ],
      [215, 150, 150],
      { align: ["left", "right", "right"] }
    );
    pdf.breakPage();
  }

  pdf.section("Other figures");
  pdf.table(["Figure", "Value"], otherFigureRows(director), [300, 215], { align: ["left", "right"] });

  pdf.section("Reasons not booked");
  if (director.notBookedReasons.length === 0) {
    pdf.paragraph("No reason was recorded for calls that were not booked.");
  } else {
    pdf.table(
      ["Reason", "Calls"],
      director.notBookedReasons.map((row) => [row.reason, String(row.count)]),
      [435, 80],
      { align: ["left", "right"] }
    );
  }

  pdf.section("Actions");
  if (director.actions.length === 0) pdf.paragraph("No actions from this period.");
  else pdf.bullets(director.actions);

  pdf.section("Important calls");
  if (director.importantCallDetails.length === 0) {
    pdf.paragraph("No calls in this period were flagged, waiting on a follow-up, missed without a return, or marked not handled well.");
  } else {
    pdf.table(
      ["When", "Caller", "Summary", "Flag"],
      director.importantCallDetails.map((call) => [
        call.whenIst,
        callerCell(call.callerType),
        call.summary,
        call.flags.map((flag) => (flag === "missed, not returned" ? "missed\nnot returned" : flag)).join("\n"),
      ]),
      [108, 148, 155, 104],
      { fontSize: director.previousPeriod ? 10 : 11, headerDark: true, align: ["left", "left", "left", "left"] }
    );
  }
}

function renderWithoutDirector(pdf: ReportPdf, report: ScorecardPeriodReport): void {
  pdf.section("Executive summary");
  pdf.paragraph(
    report.previousPeriodComparison ||
      report.incompleteReason ||
      "Director figures are not available for this period."
  );
  pdf.section("Key figures");
  pdf.tiles([
    { label: "Calls", value: fmt(report.counts.totalCalls) },
    { label: "Enquiries", value: fmt(report.counts.enquiry) },
    { label: "Missed", value: fmt(report.counts.missed) },
  ]);
  pdf.section("Performance against the previous period");
  pdf.paragraph(report.previousPeriodComparison || "No comparison is available for this report.");
  pdf.section("Reasons not booked");
  pdf.paragraph("No reasons are available for this report.");
  pdf.section("Actions");
  pdf.paragraph("No actions are available for this report.");
  pdf.section("Important calls");
  if (report.exceptions.length === 0) pdf.paragraph("No important calls are listed for this report.");
  else pdf.bullets(report.exceptions);
}

function directorLines(report: ScorecardPeriodReport): string[] {
  const title = reportTitle(report.kind);
  const director = report.director;
  if (!director) {
    return ["IHR Guwahati", title, report.period.label, `Calls: ${fmt(report.counts.totalCalls)}`];
  }
  const lines = ["IHR Guwahati", title, director.period.label];
  if (!director.complete) {
    lines.push(`Incomplete. ${director.incompleteReason ?? "This report is incomplete."}`);
  }
  lines.push("Executive summary", director.commentary, "Key figures");
  lines.push(`Calls: ${director.callsAnalysed}`);
  lines.push(`Enquiries: ${director.enquiries}`);
  lines.push(`Booked: ${director.booked}`);
  lines.push(`Booking rate: ${director.bookingRate}`);
  lines.push(`Follow-ups: ${director.followUpNeeded}`);
  lines.push(`Flagged: ${director.flaggedForReview}`);
  lines.push(`Missed: ${director.missedCalls}`);
  lines.push("Calls by service");
  for (const row of serviceRows(director)) lines.push(`${row[0]}: ${row[1]} calls, ${row[2]} booked, ${row[3]}`);
  lines.push("Other figures");
  for (const row of otherFigureRows(director)) lines.push(`${row[0]}: ${row[1]}`);
  if (director.previousPeriod) {
    lines.push("Performance against the previous period");
    lines.push(
      `${director.previousPeriod.label}: ${director.previousPeriod.callsAnalysed} calls, ${director.previousPeriod.booked} booked, booking rate ${director.previousPeriod.bookingRate}`
    );
  }
  lines.push("Reasons not booked");
  if (director.notBookedReasons.length === 0) lines.push("None recorded");
  for (const row of director.notBookedReasons) lines.push(`${row.reason}: ${row.count}`);
  lines.push("Actions");
  if (director.actions.length === 0) lines.push("None");
  for (const action of director.actions) lines.push(action);
  lines.push("Important calls");
  if (director.importantCalls.length === 0) lines.push("None");
  for (const line of director.importantCalls) lines.push(line);
  return lines;
}

/** High-level director report PDF. Not a list of every call. */
export function buildScorecardReportPdf(report: ScorecardPeriodReport, options?: ScorecardPdfOptions): Buffer {
  const incomplete = report.complete
    ? null
    : report.incompleteReason
      ? `This report is incomplete. ${report.incompleteReason}`
      : "This report is incomplete.";
  const pdf = new ReportPdf(reportTitle(report.kind), report.period.label, mockRequested(options), incomplete);
  if (report.director) renderDirector(pdf, report.director);
  else renderWithoutDirector(pdf, report);
  return pdf.finish();
}

function encodePdf(streams: string[]): Buffer {
  const font = (base: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${base} /Encoding /WinAnsiEncoding >>`;
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    font("Helvetica"),
    font("Helvetica-Bold"),
  ];
  const pageIds: number[] = [];
  streams.forEach((stream) => {
    const pageId = objects.length + 1;
    const contentId = pageId + 1;
    pageIds.push(pageId);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`
    );
    objects.push(`<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream`);
  });
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= objects.length; index++) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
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
