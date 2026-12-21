import type { DirectorPeriodReport } from "./director";

export type ReportKind = "daily" | "weekly" | "monthly";

export type HospitalPeriod = {
  kind: ReportKind;
  startIst: string;
  endIst: string;
  label: string;
};

export type ScorecardReportCounts = {
  totalCalls: number | null;
  answered: number | null;
  missed: number | null;
  enquiry: number | null;
  reportFollowUp: number | null;
  rotaAmber: number | null;
  rotaRed: number | null;
  previousPeriodTotalCalls: number | null;
};

export type ScorecardPeriodReport = {
  kind: ReportKind;
  period: HospitalPeriod;
  complete: boolean;
  incompleteReason: string | null;
  counts: ScorecardReportCounts;
  categoryCounts: { name: string; count: number }[];
  exceptions: string[];
  previousPeriodComparison: string | null;
  workbookPath: string | null;
  callLogHeaders: string[] | null;
  callLogRows: string[][] | null;
  director: DirectorPeriodReport | null;
};

export type ScorecardReportUnavailable = {
  available: false;
  kind: ReportKind;
  period: HospitalPeriod;
  reason: string;
};

export type ScorecardReportAvailable = {
  available: true;
  report: ScorecardPeriodReport;
};

export type ScorecardReportResult = ScorecardReportAvailable | ScorecardReportUnavailable;

export type ScorecardReportBuilder = {
  isAvailable(): boolean | Promise<boolean>;
  build(kind: ReportKind, period: HospitalPeriod): Promise<ScorecardReportResult>;
};

export const SCORECARD_WORKBOOK_MISSING =
  "The IHR Guwahati scorecard workbook was not readable at /workspace/ihr-scorecard/IHR_Guwahati_call_scorecard_template.xlsx and is not in this checkout. Director reports use the Daily/Weekly/Monthly headlines Aryan specified. The granular call log stays in stored history.";
