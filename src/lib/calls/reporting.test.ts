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
import { buildDirectorReport } from "./reports/director";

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
