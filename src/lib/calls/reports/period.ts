import type { HospitalPeriod, ReportKind } from "./types";

export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
export const HOSPITAL_DAY_START_HOUR = 8;

export type IstParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
};

export function toIstParts(date: Date): IstParts {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    weekday: shifted.getUTCDay(),
  };
}

export function istWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
  second = 0
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - IST_OFFSET_MS);
}

export function formatIstIso(date: Date): string {
  const p = toIstParts(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}+05:30`;
}

export function formatIstDateLabel(date: Date): string {
  const p = toIstParts(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Plain director-facing date, e.g. "20 December 2026". */
export function formatPlainIstDate(date: Date): string {
  const p = toIstParts(date);
  return `${p.day} ${MONTH_NAMES[p.month - 1]} ${p.year}`;
}

/** IST call time for reports, e.g. "20 Dec, 5:45 PM". */
export function formatIstCallTime(date: Date): string {
  const p = toIstParts(date);
  const hour12 = p.hour % 12 === 0 ? 12 : p.hour % 12;
  const ampm = p.hour < 12 ? "AM" : "PM";
  const minute = String(p.minute).padStart(2, "0");
  return `${p.day} ${MONTH_SHORT[p.month - 1]}, ${hour12}:${minute} ${ampm}`;
}

function addIstDays(year: number, month: number, day: number, delta: number): IstParts {
  const utc = Date.UTC(year, month - 1, day + delta, 12, 0, 0);
  const d = new Date(utc);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: 12,
    minute: 0,
    second: 0,
    weekday: d.getUTCDay(),
  };
}

/** Hospital day that contains `now`: 08:00 IST to 08:00 IST the next morning. */
export function hospitalDayContaining(now: Date): { start: Date; end: Date } {
  const p = toIstParts(now);
  const startDay =
    p.hour < HOSPITAL_DAY_START_HOUR
      ? addIstDays(p.year, p.month, p.day, -1)
      : p;
  const endDay = addIstDays(startDay.year, startDay.month, startDay.day, 1);
  return {
    start: istWallTimeToUtc(startDay.year, startDay.month, startDay.day, HOSPITAL_DAY_START_HOUR),
    end: istWallTimeToUtc(endDay.year, endDay.month, endDay.day, HOSPITAL_DAY_START_HOUR),
  };
}

/** The hospital day that closed at the most recent 08:00 IST. */
export function previousClosedHospitalDay(now: Date): HospitalPeriod {
  const current = hospitalDayContaining(now);
  const start = new Date(current.start.getTime() - 24 * 60 * 60 * 1000);
  return {
    kind: "daily",
    startIst: formatIstIso(start),
    endIst: formatIstIso(current.start),
    label: formatPlainIstDate(start),
  };
}

/**
 * Previous closed hospital week. Default week starts Monday 08:00 IST.
 * `weekStartsOn` uses JS weekday numbers: 0 Sunday … 6 Saturday. Default 1 (Monday).
 */
export function previousClosedHospitalWeek(
  now: Date,
  weekStartsOn = 1
): HospitalPeriod {
  const p = toIstParts(now);
  const currentDayStart =
    p.hour < HOSPITAL_DAY_START_HOUR
      ? addIstDays(p.year, p.month, p.day, -1)
      : p;
  const daysSinceWeekStart = (currentDayStart.weekday - weekStartsOn + 7) % 7;
  const thisWeekStart = addIstDays(
    currentDayStart.year,
    currentDayStart.month,
    currentDayStart.day,
    -daysSinceWeekStart
  );
  const prevWeekStart = addIstDays(thisWeekStart.year, thisWeekStart.month, thisWeekStart.day, -7);
  const start = istWallTimeToUtc(
    prevWeekStart.year,
    prevWeekStart.month,
    prevWeekStart.day,
    HOSPITAL_DAY_START_HOUR
  );
  const end = istWallTimeToUtc(
    thisWeekStart.year,
    thisWeekStart.month,
    thisWeekStart.day,
    HOSPITAL_DAY_START_HOUR
  );
  const lastDay = addIstDays(thisWeekStart.year, thisWeekStart.month, thisWeekStart.day, -1);
  return {
    kind: "weekly",
    startIst: formatIstIso(start),
    endIst: formatIstIso(end),
    label: `${formatPlainIstDate(start)} to ${formatPlainIstDate(
      istWallTimeToUtc(lastDay.year, lastDay.month, lastDay.day, HOSPITAL_DAY_START_HOUR)
    )}`,
  };
}

/** Previous calendar month, aligned to the 08:00 IST hospital boundary. */
export function previousClosedHospitalMonth(now: Date): HospitalPeriod {
  const p = toIstParts(now);
  const currentBoundaryPassed =
    p.day > 1 || (p.day === 1 && p.hour >= HOSPITAL_DAY_START_HOUR);
  let endYear = p.year;
  let endMonth = p.month;
  if (!currentBoundaryPassed) {
    endMonth -= 1;
    if (endMonth < 1) {
      endMonth = 12;
      endYear -= 1;
    }
  }
  let startMonth = endMonth - 1;
  let startYear = endYear;
  if (startMonth < 1) {
    startMonth = 12;
    startYear -= 1;
  }
  const start = istWallTimeToUtc(startYear, startMonth, 1, HOSPITAL_DAY_START_HOUR);
  const end = istWallTimeToUtc(endYear, endMonth, 1, HOSPITAL_DAY_START_HOUR);
  return {
    kind: "monthly",
    startIst: formatIstIso(start),
    endIst: formatIstIso(end),
    label: `${MONTH_NAMES[startMonth - 1]} ${startYear}`,
  };
}

export function periodForKind(
  kind: ReportKind,
  now: Date,
  weekStartsOn = 1
): HospitalPeriod {
  if (kind === "daily") return previousClosedHospitalDay(now);
  if (kind === "weekly") return previousClosedHospitalWeek(now, weekStartsOn);
  return previousClosedHospitalMonth(now);
}

export function parseClock(value: string | undefined, fallback: string): { hour: number; minute: number } {
  const raw = (value ?? fallback).trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!match) {
    const fb = /^(\d{1,2}):(\d{2})$/.exec(fallback);
    return { hour: Number(fb?.[1] ?? 8), minute: Number(fb?.[2] ?? 15) };
  }
  return {
    hour: Math.min(23, Math.max(0, Number(match[1]))),
    minute: Math.min(59, Math.max(0, Number(match[2]))),
  };
}

/** Daily sends must not fire before the 08:00 IST close. */
export function clampDailySendClock(clock: { hour: number; minute: number }): {
  hour: number;
  minute: number;
} {
  if (clock.hour < HOSPITAL_DAY_START_HOUR) {
    return { hour: HOSPITAL_DAY_START_HOUR, minute: 0 };
  }
  return clock;
}

export function istMinutesSinceMidnight(now: Date): number {
  const p = toIstParts(now);
  return p.hour * 60 + p.minute;
}

export function clockToMinutes(clock: { hour: number; minute: number }): number {
  return clock.hour * 60 + clock.minute;
}
