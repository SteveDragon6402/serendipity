import { CALL_LOG_HEADERS } from "../history/types";
import { callsInWindow } from "../history/store";
import { buildDirectorReport } from "./director";
import { periodForKind } from "./period";
import type {
  ReportKind,
  ScorecardPeriodReport,
  ScorecardReportBuilder,
  ScorecardReportResult,
} from "./types";

let registeredBuilder: ScorecardReportBuilder | null = null;

export function registerScorecardReportBuilder(builder: ScorecardReportBuilder): void {
  registeredBuilder = builder;
}

export function clearScorecardReportBuilder(): void {
  registeredBuilder = null;
}

function toScorecardReport(kind: ReportKind, now: Date, weekStartsOn: number): ScorecardPeriodReport {
  const director = buildDirectorReport(kind, now, weekStartsOn);
  const calls = callsInWindow(director.period.startIst, director.period.endIst);
  const missedCount = typeof director.missedCalls === "number" ? director.missedCalls : null;
  return {
    kind,
    period: director.period,
    complete: director.complete,
    incompleteReason: director.incompleteReason,
    counts: {
      totalCalls: director.callsAnalysed,
      answered: missedCount === null ? director.callsAnalysed : director.callsAnalysed - missedCount,
      missed: missedCount,
      enquiry: director.enquiries,
      reportFollowUp: null,
      rotaAmber: null,
      rotaRed: director.flaggedForReview,
      previousPeriodTotalCalls: director.previousPeriod?.callsAnalysed ?? null,
    },
    categoryCounts: [
      { name: "enquiry", count: director.enquiries },
      { name: "new pregnancy/delivery", count: director.newPregnancyDelivery },
    ],
    exceptions: director.importantCalls,
    previousPeriodComparison: director.commentary,
    workbookPath: director.callLogExportPath,
    callLogHeaders: [...CALL_LOG_HEADERS],
    callLogRows: calls.map((call) =>
      CALL_LOG_HEADERS.map((header) => {
        const value = call[header];
        return value === null || value === undefined ? "" : String(value);
      })
    ),
    director,
  };
}

const historyBuilder: ScorecardReportBuilder = {
  isAvailable() {
    return true;
  },
  async build(kind, period) {
    const now = new Date(period.endIst);
    return { available: true, report: toScorecardReport(kind, now, 1) };
  },
};

export function getScorecardReportBuilder(): ScorecardReportBuilder {
  return registeredBuilder ?? historyBuilder;
}

export async function buildScorecardPeriodReport(
  kind: ReportKind,
  now = new Date(),
  weekStartsOn = 1
): Promise<ScorecardReportResult> {
  const period = periodForKind(kind, now, weekStartsOn);
  if (registeredBuilder) return registeredBuilder.build(kind, period);
  return { available: true, report: toScorecardReport(kind, now, weekStartsOn) };
}

export async function isScorecardReportingAvailable(): Promise<boolean> {
  return Boolean(await getScorecardReportBuilder().isAvailable());
}
