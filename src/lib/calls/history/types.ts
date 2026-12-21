export type CallDirection = "inbound" | "outbound" | "unknown";
export type PatientType = "new" | "returning" | "unknown";
export type CareLine = "ivf_fertility" | "pregnancy_delivery" | "other" | "unknown";
export type HandledWell = "yes" | "partial" | "no";
export type RotaFlag = "green" | "amber" | "red" | "unverified" | "not_applicable";

/** One stored call. Granular log and transcript stay here; director reports do not list every call. */
export type StoredCall = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  direction: CallDirection;
  durationSeconds: number | null;
  extension: string | null;
  receptionist: string | null;
  callerNumber: string | null;
  callerName: string | null;
  disposition: string | null;
  missed: boolean;
  missedReturned: boolean | null;
  recordingPath: string | null;
  transcriptPath: string | null;
  cdrId: string | null;
  category: string | null;
  patientType: PatientType;
  careLine: CareLine;
  bookedOnCall: boolean | null;
  handledWell: HandledWell | null;
  followUpNeeded: boolean | null;
  flaggedForReview: boolean;
  attended: boolean | null;
  notBookedReason: string | null;
  rotaFlag: RotaFlag;
  summary: string | null;
  outcome: string | null;
  analysisPending: boolean;
  source: "upload" | "collector" | "cdr" | "fixture";
};

export type CdrRow = {
  id: string;
  startedAt: string;
  durationSeconds: number | null;
  direction: CallDirection;
  source: string | null;
  destination: string | null;
  extension: string | null;
  disposition: string | null;
  recordingHint: string | null;
};

export type CollectorRun = {
  id: string;
  startedAt: string;
  finishedAt: string;
  source: "scheduled-export" | "web-download" | "local-inbox";
  windowStartIst: string;
  windowEndIst: string;
  recordingsFound: number;
  cdrRows: number;
  matched: number;
  stored: number;
  analysed: number;
  missedLogged: number;
  unmatchedRecordings: string[];
  unmatchedCdr: string[];
  ok: boolean;
  error: string | null;
};

export const CALL_LOG_HEADERS = [
  "id",
  "startedAt",
  "direction",
  "durationSeconds",
  "extension",
  "receptionist",
  "callerNumber",
  "callerName",
  "disposition",
  "missed",
  "missedReturned",
  "category",
  "patientType",
  "careLine",
  "bookedOnCall",
  "handledWell",
  "followUpNeeded",
  "flaggedForReview",
  "attended",
  "notBookedReason",
  "rotaFlag",
  "summary",
  "outcome",
  "recordingPath",
  "transcriptPath",
  "cdrId",
  "source",
] as const;
