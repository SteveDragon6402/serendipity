import type { HospitalPeriod, ReportKind } from "./types";
import type { CareLine, StoredCall } from "../history/types";
import {
  callsInWindow,
  successfulRunCovering,
  writePeriodExport,
  writePeriodReportJson,
} from "../history/store";
import { formatIstCallTime, periodForKind, previousClosedHospitalMonth, previousClosedHospitalWeek } from "./period";

export type CountOrUnavailable = number | "not available";

export type ImportantCall = {
  startedAt: string;
  whenIst: string;
  callerType: string;
  summary: string;
  flags: string[];
};

export type ServiceSectionId =
  | "ivf_fertility"
  | "pregnancy_delivery"
  | "paediatrics_others"
  | "report_collection";

export type ServiceSectionStats = {
  id: ServiceSectionId;
  label: string;
  calls: number;
  booked: number;
  bookingRate: string;
};

export const SERVICE_SECTION_ORDER: { id: ServiceSectionId; label: string }[] = [
  { id: "ivf_fertility", label: "IVF/fertility" },
  { id: "pregnancy_delivery", label: "Pregnancy/delivery" },
  { id: "paediatrics_others", label: "Paediatrics and others" },
  { id: "report_collection", label: "Report collection" },
];

/** A call with no category and no service in the summary. Shown apart from the four sections. */
export type CallClassification = ServiceSectionId | "missed_no_category";

export type DirectorPeriodReport = {
  kind: ReportKind;
  period: HospitalPeriod;
  complete: boolean;
  incompleteReason: string | null;
  callsAnalysed: number;
  enquiries: number;
  newPregnancyDelivery: number;
  newCallers: number;
  returningCallers: number;
  ivfFertility: number | null;
  pregnancyDelivery: number | null;
  serviceSections: ServiceSectionStats[];
  missedNoCategory: number;
  booked: number;
  bookingRate: string;
  handledWell: { yes: number; partial: number; no: number };
  followUpNeeded: number;
  flaggedForReview: number;
  missedCalls: CountOrUnavailable;
  missedReturned: CountOrUnavailable;
  attended: CountOrUnavailable;
  showRate: string | null;
  notBookedReasons: { reason: string; count: number }[];
  previousPeriod: {
    label: string;
    callsAnalysed: number;
    booked: number;
    bookingRate: string;
  } | null;
  commentary: string;
  actions: string[];
  importantCalls: string[];
  importantCallDetails: ImportantCall[];
  callLogExportPath: string | null;
};

function rate(booked: number, analysed: number): string {
  if (analysed <= 0) return "n/a";
  return `${Math.round((booked / analysed) * 100)}%`;
}

function noun(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function capitalise(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isEnquiry(call: StoredCall): boolean {
  return (call.category ?? "").toLowerCase().includes("enquiry");
}

function isNewPregnancyDelivery(call: StoredCall): boolean {
  const category = (call.category ?? "").toLowerCase();
  return category.includes("pregnancy") || category.includes("delivery");
}

/**
 * The comparison period is the one immediately before the report period.
 * previousClosed* already returns the period that closed before its argument,
 * so the instant must fall inside the report period. Stepping back from the
 * period start lands in the period before that and skips a week or a month.
 */
function instantInside(period: HospitalPeriod): Date {
  return new Date(Date.parse(period.startIst) + 24 * 60 * 60 * 1000);
}

function previousPeriodFor(kind: ReportKind, now: Date, weekStartsOn: number): HospitalPeriod | null {
  if (kind === "daily") return null;
  if (kind === "weekly") {
    const current = previousClosedHospitalWeek(now, weekStartsOn);
    return previousClosedHospitalWeek(instantInside(current), weekStartsOn);
  }
  const current = previousClosedHospitalMonth(now);
  return previousClosedHospitalMonth(instantInside(current));
}

function narrativeText(call: StoredCall): string {
  return [call.summary, call.outcome].filter(Boolean).join(" ");
}

function blobText(call: StoredCall): string {
  return [call.category, call.summary, call.outcome].filter(Boolean).join(" ").toLowerCase();
}

/** Collecting or following up a report or result, including a results call on an IVF line. */
function isReportCollection(call: StoredCall): boolean {
  const text = blobText(call);
  if (!text) return false;
  if (/report\s*follow/.test(text)) return true;
  if (/\breports?\b/.test(text) && /(follow|collect|pickup|pick up|result)/.test(text)) return true;
  if (/blood test results|test results|results explained/.test(text)) return true;
  if ((call.category ?? "").toLowerCase().includes("report")) return true;
  return false;
}

function serviceFromWords(text: string): ServiceSectionId | null {
  const value = text.toLowerCase();
  if (!value.trim()) return null;
  if (/\b(ivf|fertility)\b/.test(value)) return "ivf_fertility";
  if (/\bpaediatrics?\b|\bpediatrics?\b/.test(value)) return "paediatrics_others";
  if (/\bpregnan|\bdeliver|\bmaternity\b|\bantenatal\b/.test(value)) return "pregnancy_delivery";
  return null;
}

function serviceFromCareLine(line: CareLine): ServiceSectionId | null {
  if (line === "ivf_fertility") return "ivf_fertility";
  if (line === "pregnancy_delivery") return "pregnancy_delivery";
  if (line === "other") return "paediatrics_others";
  return null;
}

/**
 * Exactly one section, or missed_no_category.
 * A missed call with no category stays outside the four sections. Otherwise report
 * collection wins. A summary that names a service overrides a
 * stored care line that disagrees with it, which is how a default pregnancy/delivery
 * line is corrected when the call was about IVF. Care line is used when the
 * summary does not name a service. Anything else is paediatrics and others.
 */
export function classifyService(call: StoredCall): CallClassification {
  const narrative = serviceFromWords(narrativeText(call));
  const fromCategory = serviceFromWords(call.category ?? "");
  const fromLine = serviceFromCareLine(call.careLine);
  const category = (call.category ?? "").trim();
  if (call.missed && !category) return "missed_no_category";
  if (isReportCollection(call)) return "report_collection";
  if (narrative && fromLine && narrative !== fromLine) return narrative;
  return narrative ?? fromCategory ?? fromLine ?? "paediatrics_others";
}

export function describeCaller(call: StoredCall): string {
  const who =
    call.patientType === "new" ? "New" : call.patientType === "returning" ? "Returning" : "Unknown caller";
  const classification = classifyService(call);
  if (classification === "missed_no_category") return who;
  const label = SERVICE_SECTION_ORDER.find((section) => section.id === classification)?.label ?? "Paediatrics and others";
  const category = call.category?.trim() ?? "";
  const categoryLower = category.toLowerCase();
  const categoryAlreadyNamesSection =
    (classification === "report_collection" && categoryLower.includes("report")) ||
    (classification === "pregnancy_delivery" && /pregnan|deliver/.test(categoryLower)) ||
    (classification === "ivf_fertility" && /ivf|fertility/.test(categoryLower)) ||
    (classification === "paediatrics_others" && /paediatric|pediatric/.test(categoryLower));
  const parts = [who];
  if (category && !categoryAlreadyNamesSection) parts.push(category);
  parts.push(label);
  return parts.join(", ");
}

function importantFlags(call: StoredCall): string[] {
  const flags: string[] = [];
  if (call.flaggedForReview) flags.push("flagged");
  if (call.followUpNeeded) flags.push("follow-up needed");
  if (call.missed && call.missedReturned === false) flags.push("missed, not returned");
  if (call.handledWell === "no") flags.push("not handled well");
  return flags;
}

function importantCallRecords(calls: StoredCall[], limit: number): ImportantCall[] {
  const ranked = [...calls]
    .filter((call) => importantFlags(call).length > 0)
    .sort((a, b) => Number(b.flaggedForReview) - Number(a.flaggedForReview));
  return ranked.slice(0, limit).map((call) => {
    const started = new Date(call.startedAt);
    const flags = importantFlags(call);
    const summary =
      call.summary?.trim() ||
      call.outcome?.trim() ||
      (call.missed ? "Missed call" : "No summary");
    return {
      startedAt: call.startedAt,
      whenIst: Number.isNaN(started.getTime()) ? call.startedAt : formatIstCallTime(started),
      callerType: describeCaller(call),
      summary,
      flags,
    };
  });
}

function formatImportantLine(call: ImportantCall): string {
  return [call.whenIst, call.callerType, call.summary, call.flags.join(", ")].join(" | ");
}

function countServiceSections(calls: StoredCall[]): ServiceSectionStats[] {
  return SERVICE_SECTION_ORDER.map((section) => {
    const matched = calls.filter((call) => classifyService(call) === section.id);
    const booked = matched.filter((call) => call.bookedOnCall === true).length;
    return {
      id: section.id,
      label: section.label,
      calls: matched.length,
      booked,
      bookingRate: rate(booked, matched.length),
    };
  });
}

function summarise(calls: StoredCall[], cdrPresent: boolean) {
  const conversations = calls.filter((call) => !call.missed);
  const booked = calls.filter((call) => call.bookedOnCall === true).length;
  const attendedKnown = conversations.filter((call) => call.attended !== null);
  const attendedYes = attendedKnown.filter((call) => call.attended === true).length;
  const reasons = new Map<string, number>();
  for (const call of conversations) {
    if (call.bookedOnCall === false && call.notBookedReason) {
      reasons.set(call.notBookedReason, (reasons.get(call.notBookedReason) ?? 0) + 1);
    }
  }
  return {
    analysed: calls.length,
    enquiries: conversations.filter(isEnquiry).length,
    newPregnancyDelivery: conversations.filter(isNewPregnancyDelivery).length,
    newCallers: conversations.filter((call) => call.patientType === "new").length,
    returningCallers: conversations.filter((call) => call.patientType === "returning").length,
    sections: countServiceSections(calls),
    missedNoCategory: calls.filter((call) => classifyService(call) === "missed_no_category").length,
    booked,
    bookingRate: rate(booked, calls.length),
    handledWell: {
      yes: conversations.filter((call) => call.handledWell === "yes").length,
      partial: conversations.filter((call) => call.handledWell === "partial").length,
      no: conversations.filter((call) => call.handledWell === "no").length,
    },
    followUpNeeded: conversations.filter((call) => call.followUpNeeded === true).length,
    flaggedForReview: calls.filter((call) => call.flaggedForReview).length,
    missedCalls: cdrPresent ? calls.filter((call) => call.missed).length : ("not available" as const),
    missedReturned: cdrPresent
      ? calls.filter((call) => call.missed && call.missedReturned === true).length
      : ("not available" as const),
    attended: attendedKnown.length ? attendedYes : ("not available" as const),
    showRate: attendedKnown.length ? rate(attendedYes, booked || attendedKnown.length) : null,
    notBookedReasons: [...reasons.entries()]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
}

function attentionSentence(stats: ReturnType<typeof summarise>): string {
  const attention: string[] = [];
  if (stats.followUpNeeded) {
    attention.push(
      stats.followUpNeeded === 1 ? "1 call needs a follow-up" : `${stats.followUpNeeded} calls need a follow-up`
    );
  }
  if (stats.flaggedForReview) {
    attention.push(
      stats.flaggedForReview === 1
        ? "1 call was flagged for review"
        : `${stats.flaggedForReview} calls were flagged for review`
    );
  }
  if (typeof stats.missedCalls === "number" && stats.missedCalls > 0) {
    if (stats.missedCalls === 1) {
      attention.push(stats.missedReturned === 0 ? "1 call was missed and not returned" : "1 call was missed");
    } else {
      attention.push(`${stats.missedCalls} calls were missed`);
    }
  }
  if (stats.handledWell.no) {
    attention.push(
      stats.handledWell.no === 1 ? "1 call was not handled well" : `${stats.handledWell.no} calls were not handled well`
    );
  }
  if (attention.length === 0) return "No calls need a follow-up or review.";
  if (attention.length === 1) return `${capitalise(attention[0])}.`;
  const last = attention[attention.length - 1];
  return `${capitalise(attention.slice(0, -1).join(", "))}, and ${last}.`;
}

function buildCommentary(
  kind: ReportKind,
  period: HospitalPeriod,
  stats: ReturnType<typeof summarise>,
  previous: HospitalPeriod | null,
  previousStats: ReturnType<typeof summarise> | null,
  callCount: number
): string {
  if (callCount === 0) return "There are no stored calls for this period.";

  const analysed = `${noun(stats.analysed, "call was", "calls were")} analysed`;
  const bookedLead =
    stats.booked === 0
      ? `No calls were booked on the call, a booking rate of ${stats.bookingRate}`
      : `${noun(stats.booked, "call", "calls")} ${stats.booked === 1 ? "was" : "were"} booked on the call, a booking rate of ${stats.bookingRate}`;

  if (kind !== "daily" && previous && previousStats && previousStats.analysed === 0) {
    const bookedInSentence = `${bookedLead.charAt(0).toLowerCase()}${bookedLead.slice(1)}`;
    return `${capitalise(analysed)} in ${period.label}, and ${bookedInSentence}. ${previous.label} had no calls, so there is no comparison. ${attentionSentence(stats)}`;
  }

  let opening: string;
  if (kind !== "daily" && previous && previousStats) {
    const comparedWith = kind === "weekly" ? "the previous week" : "the previous month";
    opening = `${capitalise(analysed)}, compared with ${noun(previousStats.analysed, "call", "calls")} in ${comparedWith}, ${previous.label}.`;
  } else if (kind === "daily") {
    opening = `${capitalise(analysed)} on ${period.label}.`;
  } else {
    opening = `${capitalise(analysed)}.`;
  }

  const booked =
    kind !== "daily" && previousStats && previousStats.bookingRate !== "n/a"
      ? `${bookedLead}, versus ${previousStats.bookingRate} previously`
      : bookedLead;
  return `${opening} ${booked}. ${attentionSentence(stats)}`;
}

export function buildDirectorReport(
  kind: ReportKind,
  now = new Date(),
  weekStartsOn = 1
): DirectorPeriodReport {
  const period = periodForKind(kind, now, weekStartsOn);
  const calls = callsInWindow(period.startIst, period.endIst);
  const cdrPresent = calls.some((call) => call.source === "cdr" || call.source === "collector" || call.cdrId);
  const run = successfulRunCovering(period.startIst, period.endIst);
  const complete = calls.length > 0 || Boolean(run);
  const incompleteReason = calls.length === 0 ? "There are no stored calls for this period." : null;
  const stats = summarise(calls, cdrPresent);
  const previous = previousPeriodFor(kind, now, weekStartsOn);
  const previousCalls = previous ? callsInWindow(previous.startIst, previous.endIst) : [];
  const previousStats = previous ? summarise(previousCalls, previousCalls.some((call) => Boolean(call.cdrId))) : null;
  const important = importantCallRecords(calls, kind === "daily" ? 3 : 5);

  const actions: string[] = [];
  if (stats.followUpNeeded) {
    actions.push(stats.followUpNeeded === 1 ? "Follow up 1 call." : `Follow up ${stats.followUpNeeded} calls.`);
  }
  if (stats.flaggedForReview) {
    actions.push(
      stats.flaggedForReview === 1 ? "Review 1 flagged call." : `Review ${stats.flaggedForReview} flagged calls.`
    );
  }
  if (stats.handledWell.no) {
    actions.push(
      stats.handledWell.no === 1
        ? "Coach on 1 call marked not handled well."
        : `Coach on ${stats.handledWell.no} calls marked not handled well.`
    );
  }
  if (stats.notBookedReasons[0]) {
    actions.push(`Main reason not booked: ${stats.notBookedReasons[0].reason}.`);
  }

  const exportPath = writePeriodExport(kind, period.label, calls);
  const report: DirectorPeriodReport = {
    kind,
    period,
    complete,
    incompleteReason,
    callsAnalysed: stats.analysed,
    enquiries: stats.enquiries,
    newPregnancyDelivery: stats.newPregnancyDelivery,
    newCallers: stats.newCallers,
    returningCallers: stats.returningCallers,
    ivfFertility: stats.sections.find((section) => section.id === "ivf_fertility")?.calls ?? 0,
    pregnancyDelivery: stats.sections.find((section) => section.id === "pregnancy_delivery")?.calls ?? 0,
    serviceSections: stats.sections,
    missedNoCategory: stats.missedNoCategory,
    booked: stats.booked,
    bookingRate: stats.bookingRate,
    handledWell: stats.handledWell,
    followUpNeeded: stats.followUpNeeded,
    flaggedForReview: stats.flaggedForReview,
    missedCalls: stats.missedCalls,
    missedReturned: stats.missedReturned,
    attended: kind === "daily" ? "not available" : stats.attended,
    showRate: kind === "monthly" ? stats.showRate : null,
    notBookedReasons: stats.notBookedReasons,
    previousPeriod:
      previous && previousStats
        ? {
            label: previous.label,
            callsAnalysed: previousStats.analysed,
            booked: previousStats.booked,
            bookingRate: previousStats.bookingRate,
          }
        : null,
    commentary: buildCommentary(kind, period, stats, previous, previousStats, calls.length),
    actions,
    importantCalls: important.map(formatImportantLine),
    importantCallDetails: important,
    callLogExportPath: exportPath,
  };
  writePeriodReportJson(kind, report);
  return report;
}
