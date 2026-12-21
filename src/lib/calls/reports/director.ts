import type { HospitalPeriod, ReportKind } from "./types";
import type { StoredCall } from "../history/types";
import {
  callsInWindow,
  successfulRunCovering,
  writePeriodExport,
  writePeriodReportJson,
} from "../history/store";
import { periodForKind, previousClosedHospitalMonth, previousClosedHospitalWeek } from "./period";

export type CountOrUnavailable = number | "not available";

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
  callLogExportPath: string | null;
};

function rate(booked: number, analysed: number): string {
  if (analysed <= 0) return "n/a";
  return `${Math.round((booked / analysed) * 100)}%`;
}

function isEnquiry(call: StoredCall): boolean {
  return (call.category ?? "").toLowerCase().includes("enquiry");
}

function isNewPregnancyDelivery(call: StoredCall): boolean {
  const category = (call.category ?? "").toLowerCase();
  return category.includes("pregnancy") || category.includes("delivery");
}

function previousPeriodFor(kind: ReportKind, now: Date, weekStartsOn: number): HospitalPeriod | null {
  if (kind === "daily") return null;
  if (kind === "weekly") {
    const current = previousClosedHospitalWeek(now, weekStartsOn);
    const earlier = new Date(Date.parse(current.startIst) - 24 * 60 * 60 * 1000);
    return previousClosedHospitalWeek(earlier, weekStartsOn);
  }
  const current = previousClosedHospitalMonth(now);
  const earlier = new Date(Date.parse(current.startIst) - 24 * 60 * 60 * 1000);
  return previousClosedHospitalMonth(earlier);
}

function importantLines(calls: StoredCall[], limit: number): string[] {
  const ranked = [...calls]
    .filter(
      (call) =>
        call.flaggedForReview ||
        call.handledWell === "no" ||
        call.followUpNeeded ||
        (call.missed && call.missedReturned === false)
    )
    .sort((a, b) => Number(b.flaggedForReview) - Number(a.flaggedForReview));
  return ranked.slice(0, limit).map((call) => {
    const bits = [
      call.startedAt,
      call.category || "unclassified",
      call.summary || call.outcome || (call.missed ? "missed call" : "no summary"),
    ];
    if (call.flaggedForReview) bits.push("flagged");
    if (call.followUpNeeded) bits.push("follow-up needed");
    return bits.join(" — ");
  });
}

function summarise(calls: StoredCall[], cdrPresent: boolean) {
  const analysed = calls.filter((call) => !call.missed);
  const booked = analysed.filter((call) => call.bookedOnCall === true).length;
  const attendedKnown = analysed.filter((call) => call.attended !== null);
  const attendedYes = attendedKnown.filter((call) => call.attended === true).length;
  const reasons = new Map<string, number>();
  for (const call of analysed) {
    if (call.bookedOnCall === false && call.notBookedReason) {
      reasons.set(call.notBookedReason, (reasons.get(call.notBookedReason) ?? 0) + 1);
    }
  }
  return {
    analysed: analysed.length,
    enquiries: analysed.filter(isEnquiry).length,
    newPregnancyDelivery: analysed.filter(isNewPregnancyDelivery).length,
    newCallers: analysed.filter((call) => call.patientType === "new").length,
    returningCallers: analysed.filter((call) => call.patientType === "returning").length,
    ivfFertility: analysed.filter((call) => call.careLine === "ivf_fertility").length,
    pregnancyDelivery: analysed.filter((call) => call.careLine === "pregnancy_delivery").length,
    booked,
    bookingRate: rate(booked, analysed.length),
    handledWell: {
      yes: analysed.filter((call) => call.handledWell === "yes").length,
      partial: analysed.filter((call) => call.handledWell === "partial").length,
      no: analysed.filter((call) => call.handledWell === "no").length,
    },
    followUpNeeded: analysed.filter((call) => call.followUpNeeded === true).length,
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
  const incompleteReason =
    calls.length === 0 ? "There are no stored calls for this period." : null;
  const stats = summarise(calls, cdrPresent);
  const previous = previousPeriodFor(kind, now, weekStartsOn);
  const previousCalls = previous ? callsInWindow(previous.startIst, previous.endIst) : [];
  const previousStats = previous ? summarise(previousCalls, previousCalls.some((call) => Boolean(call.cdrId))) : null;

  const commentaryParts: string[] = [];
  if (calls.length === 0) {
    commentaryParts.push("There are no stored calls for this period.");
  } else if (kind === "daily") {
    commentaryParts.push(
      `${stats.analysed} calls analysed. ${stats.booked} booked on the call (${stats.bookingRate}).`
    );
  } else if (previous && previousStats) {
    const delta = stats.analysed - previousStats.analysed;
    commentaryParts.push(
      `${stats.analysed} calls analysed versus ${previousStats.analysed} in ${previous.label} (${delta >= 0 ? "+" : ""}${delta}). Booking rate ${stats.bookingRate} versus ${previousStats.bookingRate}.`
    );
  }
  if (stats.flaggedForReview) commentaryParts.push(`${stats.flaggedForReview} calls flagged for review.`);
  if (stats.missedCalls === "not available") {
    commentaryParts.push("Missed-call counts are not available without EPBX CDR.");
  }

  const actions: string[] = [];
  if (stats.followUpNeeded) actions.push(`Follow up ${stats.followUpNeeded} calls.`);
  if (stats.flaggedForReview) actions.push(`Review ${stats.flaggedForReview} flagged calls.`);
  if (stats.handledWell.no) actions.push(`Coach on ${stats.handledWell.no} calls marked not handled well.`);
  if (kind !== "daily" && stats.notBookedReasons[0]) {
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
    ivfFertility: kind === "daily" ? null : stats.ivfFertility,
    pregnancyDelivery: kind === "daily" ? null : stats.pregnancyDelivery,
    booked: stats.booked,
    bookingRate: stats.bookingRate,
    handledWell: stats.handledWell,
    followUpNeeded: stats.followUpNeeded,
    flaggedForReview: stats.flaggedForReview,
    missedCalls: stats.missedCalls,
    missedReturned: stats.missedReturned,
    attended: kind === "daily" ? "not available" : stats.attended,
    showRate: kind === "monthly" ? stats.showRate : null,
    notBookedReasons: kind === "daily" ? [] : stats.notBookedReasons,
    previousPeriod:
      previous && previousStats
        ? {
            label: previous.label,
            callsAnalysed: previousStats.analysed,
            booked: previousStats.booked,
            bookingRate: previousStats.bookingRate,
          }
        : null,
    commentary: commentaryParts.join(" "),
    actions,
    importantCalls: importantLines(calls, kind === "daily" ? 3 : 5),
    callLogExportPath: exportPath,
  };
  writePeriodReportJson(kind, report);
  return report;
}
