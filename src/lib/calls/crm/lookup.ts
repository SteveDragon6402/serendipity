import { findCallsByPhone, readCallHistory } from "../history/store";
import { normalizePhone } from "../history/phone";
import type { StoredCall } from "../history/types";

export type CrmLookup = {
  phone: string;
  known: boolean;
  callerName: string | null;
  patientType: "new" | "returning" | "unknown";
  followUpNeeded: boolean;
  lastCall: StoredCall | null;
  previousCalls: StoredCall[];
  exportShape: {
    phone: string;
    callerName: string | null;
    calls: Array<{
      id: string;
      startedAt: string;
      outcome: string | null;
      category: string | null;
      bookedOnCall: boolean | null;
      followUpNeeded: boolean | null;
      summary: string | null;
    }>;
  };
};

export function lookupCaller(phone: string): CrmLookup {
  const normalised = normalizePhone(phone) ?? phone.replace(/\D/g, "");
  const calls = findCallsByPhone(phone);
  const lastCall = calls[0] ?? null;
  const names = calls.map((call) => call.callerName).filter((name): name is string => Boolean(name));
  const followUpNeeded = calls.some((call) => call.followUpNeeded === true);
  const patientType =
    calls.length > 1 ? "returning" : calls.length === 1 ? calls[0].patientType : "unknown";
  return {
    phone: normalised,
    known: Boolean(names[0] || calls.length),
    callerName: names[0] ?? null,
    patientType: calls.length > 1 ? "returning" : patientType,
    followUpNeeded,
    lastCall,
    previousCalls: calls.slice(1),
    exportShape: {
      phone: normalised,
      callerName: names[0] ?? null,
      calls: calls.map((call) => ({
        id: call.id,
        startedAt: call.startedAt,
        outcome: call.outcome,
        category: call.category,
        bookedOnCall: call.bookedOnCall,
        followUpNeeded: call.followUpNeeded,
        summary: call.summary,
      })),
    },
  };
}

export function crmDirectorySize(): number {
  const phones = new Set(
    readCallHistory()
      .map((call) => normalizePhone(call.callerNumber))
      .filter((value): value is string => Boolean(value))
  );
  return phones.size;
}
