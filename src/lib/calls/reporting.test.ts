import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { parseCdrCsv } from "./collector/cdr";
import { matchRecordingsToCdr } from "./collector/match";
import { runCollector } from "./collector/run";
import { scheduledExportSource } from "./collector/sources";
import { lookupCaller } from "./crm/lookup";
import { normalizePhone } from "./history/phone";
import { readCallHistory, writeCallHistory } from "./history/store";
import type { StoredCall } from "./history/types";
import { buildScorecardPeriodReport } from "./reports/builder";
import { buildDirectorReport } from "./reports/director";
import { buildScorecardReportPdf } from "./reports/artifacts";

const root = mkdtempSync(path.join(tmpdir(), "call-records-"));

function sampleCall(partial: Partial<StoredCall> & Pick<StoredCall, "id" | "startedAt">): StoredCall {
  return {
    endedAt: null,
    direction: "inbound",
    durationSeconds: 120,
    extension: "100",
    receptionist: "Asha",
    callerNumber: "919876543210",
    callerName: "Meera",
    disposition: "ANSWERED",
    missed: false,
    missedReturned: null,
    recordingPath: null,
    transcriptPath: null,
    cdrId: null,
    category: "enquiry",
    patientType: "new",
    careLine: "pregnancy_delivery",
    bookedOnCall: true,
    handledWell: "yes",
    followUpNeeded: false,
    flaggedForReview: false,
    attended: null,
    notBookedReason: null,
    rotaFlag: "green",
    summary: "Asked about delivery package",
    outcome: "booked",
    analysisPending: false,
    source: "fixture",
    ...partial,
  };
}

before(() => {
  process.env.CALL_RECORDS_DIR = root;
  process.env.CALL_COLLECTOR_ANALYSE = "false";
  mkdirSync(path.join(root, "inbox", "recordings"), { recursive: true });
  mkdirSync(path.join(root, "inbox", "cdr"), { recursive: true });
});

after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("phone and CDR", () => {
  it("normalises Indian numbers", () => {
    assert.equal(normalizePhone("98765 43210"), "919876543210");
    assert.equal(normalizePhone("withheld"), null);
  });

  it("parses a CDR export and matches a recording by id", () => {
    const csv = `uniqueid,start,duration,direction,src,dst,extension,disposition,recording
cdr-answered,2026-12-20 09:15:00,180,inbound,9876543210,100,100,ANSWERED,cdr-answered.wav`;
    const rows = parseCdrCsv(csv);
    assert.equal(rows.length, 1);
    const matched = matchRecordingsToCdr(
      [{ fileName: "cdr-answered.wav", absolutePath: "/tmp/cdr-answered.wav" }],
      rows
    );
    assert.equal(matched.pairs.length, 1);
  });
});

describe("collector and reports", () => {
  it("stores matched recordings and missed CDR rows without calling Sarvam", async () => {
    copyFileSync(
      path.join(process.cwd(), "testdata", "collector", "export.csv"),
      path.join(root, "inbox", "cdr", "export.csv")
    );
    writeFileSync(path.join(root, "inbox", "recordings", "cdr-answered.wav"), "fake-audio");
    process.env.CALL_COLLECTOR_RECORDINGS_DIR = path.join(root, "inbox", "recordings");
    process.env.CALL_COLLECTOR_CDR_PATH = path.join(root, "inbox", "cdr", "export.csv");
    const run = await runCollector({
      source: scheduledExportSource(),
      now: new Date("2026-12-21T03:30:00.000Z"),
    });
    assert.equal(run.ok, true);
    assert.equal(run.matched, 1);
    const history = readCallHistory();
    assert.equal(history.length, 2);
    assert.ok(history.some((call) => call.missed));
  });

  it("builds a high-level daily report from stored calls", () => {
    writeCallHistory([
      sampleCall({ id: "a1", startedAt: "2026-12-20T04:00:00.000Z", flaggedForReview: true }),
      sampleCall({
        id: "a2",
        startedAt: "2026-12-20T05:00:00.000Z",
        callerNumber: "919123456780",
        callerName: null,
        bookedOnCall: false,
        handledWell: "no",
        followUpNeeded: true,
        category: "new pregnancy/delivery",
        patientType: "returning",
      }),
    ]);
    const report = buildDirectorReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(report.callsAnalysed, 2);
    assert.equal(report.enquiries, 1);
    assert.equal(report.newPregnancyDelivery, 1);
    assert.equal(report.booked, 1);
    assert.equal(report.bookingRate, "50%");
    assert.ok(report.importantCalls.length <= 3);
    assert.equal(report.missedCalls, "not available");
    assert.ok(report.callLogExportPath);
  });

  it("looks up a caller from stored history", () => {
    writeCallHistory([
      sampleCall({ id: "c1", startedAt: "2026-12-19T04:00:00.000Z" }),
      sampleCall({
        id: "c2",
        startedAt: "2026-12-20T04:00:00.000Z",
        followUpNeeded: true,
        outcome: "follow-up",
      }),
    ]);
    const lookup = lookupCaller("9876543210");
    assert.equal(lookup.callerName, "Meera");
    assert.equal(lookup.patientType, "returning");
    assert.equal(lookup.followUpNeeded, true);
    assert.equal(lookup.lastCall?.id, "c2");
    assert.equal(lookup.previousCalls.length, 1);
    assert.equal(lookup.exportShape.calls.length, 2);
  });
});

describe("director report wording and periods", () => {
  it("uses singular grammar for one call", () => {
    writeCallHistory([
      sampleCall({
        id: "gram-1",
        startedAt: "2026-12-20T04:00:00.000Z",
        bookedOnCall: false,
        handledWell: "no",
        followUpNeeded: true,
        flaggedForReview: true,
        notBookedReason: "price",
      }),
    ]);
    const report = buildDirectorReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.match(report.commentary, /1 call was analysed/);
    assert.match(report.commentary, /1 call was flagged for review/);
    assert.equal(report.actions.includes("Follow up 1 call."), true);
    assert.equal(report.actions.includes("Review 1 flagged call."), true);
    assert.equal(report.actions.includes("Coach on 1 call marked not handled well."), true);
    assert.equal(/\b1 calls\b/.test(report.commentary), false);
    assert.equal(report.actions.some((action) => /\b1 calls\b/.test(action)), false);
    assert.equal(report.notBookedReasons[0]?.reason, "price");
  });

  it("shows important call times in IST", () => {
    writeCallHistory([
      sampleCall({
        id: "ist-1",
        startedAt: "2026-12-20T12:15:00.000Z",
        flaggedForReview: true,
        summary: "Pregnancy enquiry",
        callerName: "Mock Caller",
      }),
    ]);
    const report = buildDirectorReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(report.importantCallDetails[0]?.whenIst, "20 Dec, 5:45 PM");
    assert.match(report.importantCalls[0] ?? "", /20 Dec, 5:45 PM/);
    assert.equal((report.importantCalls[0] ?? "").includes("2026-12-20T12:15"), false);
  });

  it("compares a monthly report with the immediately previous month", () => {
    writeCallHistory([]);
    const report = buildDirectorReport("monthly", new Date("2027-01-01T03:30:00.000Z"));
    assert.equal(report.period.label, "December 2026");
    assert.equal(report.previousPeriod?.label, "November 2026");
  });

  it("compares a weekly report with the immediately previous week", () => {
    writeCallHistory([]);
    const report = buildDirectorReport("weekly", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(report.period.label, "14 December 2026 to 20 December 2026");
    assert.equal(report.previousPeriod?.label, "7 December 2026 to 13 December 2026");
    assert.equal(report.period.label.includes("\u2013"), false);
  });

  it("counts missed calls in calls analysed and still lists them separately", () => {
    writeCallHistory([
      sampleCall({
        id: "miss-answered",
        startedAt: "2026-12-20T04:00:00.000Z",
        bookedOnCall: true,
        source: "cdr",
        cdrId: "miss-answered",
      }),
      sampleCall({
        id: "miss-missed",
        startedAt: "2026-12-20T06:00:00.000Z",
        missed: true,
        missedReturned: false,
        disposition: "NO ANSWER",
        category: null,
        patientType: "unknown",
        careLine: "unknown",
        handledWell: null,
        bookedOnCall: false,
        source: "cdr",
        cdrId: "miss-missed",
      }),
    ]);
    const report = buildDirectorReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(report.callsAnalysed, 2);
    assert.equal(report.missedCalls, 1);
    assert.equal(report.booked, 1);
    assert.equal(report.bookingRate, "50%");
    assert.equal(report.enquiries, 1);
  });

  it("renders the director headings in the PDF and keeps the mock banner off by default", async () => {
    writeCallHistory([
      sampleCall({
        id: "pdf-1",
        startedAt: "2026-12-20T12:15:00.000Z",
        bookedOnCall: false,
        flaggedForReview: true,
        notBookedReason: "price",
        summary: "Found the price high",
      }),
    ]);
    const result = await buildScorecardPeriodReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.available, true);
    if (!result.available) return;
    const pdf = buildScorecardReportPdf(result.report).toString("latin1");
    for (const heading of [
      "IHR Guwahati",
      "Daily call report",
      "20 December 2026",
      "Executive summary",
      "Key figures",
      "Performance against the previous period",
      "Reasons not booked",
      "Actions",
      "Important calls",
      "20 Dec, 5:45 PM",
      "price",
    ]) {
      assert.equal(pdf.includes(heading), true, heading);
    }
    assert.equal(pdf.includes("Window:"), false);
    assert.equal(pdf.includes("Status: complete"), false);
    assert.equal(pdf.includes("MOCK DATA"), false);
    assert.equal(pdf.includes("\u2013"), false);
    const mocked = buildScorecardReportPdf(result.report, { mockData: true }).toString("latin1");
    assert.equal(mocked.includes("MOCK DATA"), true);
    process.env.DIRECTOR_REPORT_MOCK_DATA = "true";
    try {
      const fromEnv = buildScorecardReportPdf(result.report).toString("latin1");
      assert.equal(fromEnv.includes("MOCK DATA"), true);
      const forcedOff = buildScorecardReportPdf(result.report, { mockData: false }).toString("latin1");
      assert.equal(forcedOff.includes("MOCK DATA"), false);
    } finally {
      delete process.env.DIRECTOR_REPORT_MOCK_DATA;
    }
  });
});
