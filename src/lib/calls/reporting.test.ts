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
import { buildDirectorReport, classifyService, describeCaller } from "./reports/director";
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
      "Calls by service",
      "Paediatrics and others",
      "Report collection",
      "Missed, no category",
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
    assert.equal(pdf.includes("Performance against the previous period"), false);
    assert.equal(pdf.includes("not compared with the previous day"), false);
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

function mockCall(partial: Partial<StoredCall> & Pick<StoredCall, "id" | "startedAt">): StoredCall {
  return {
    endedAt: null,
    direction: "inbound",
    durationSeconds: 180,
    extension: "204",
    receptionist: "Priya",
    callerNumber: "919800000000",
    callerName: null,
    disposition: "ANSWERED",
    missed: false,
    missedReturned: null,
    recordingPath: null,
    transcriptPath: null,
    category: "enquiry",
    patientType: "new",
    careLine: "pregnancy_delivery",
    bookedOnCall: false,
    handledWell: "yes",
    followUpNeeded: false,
    flaggedForReview: false,
    attended: null,
    notBookedReason: null,
    rotaFlag: "not_applicable",
    summary: null,
    outcome: null,
    analysisPending: false,
    source: "cdr",
    ...partial,
    cdrId: partial.cdrId === undefined ? partial.id : partial.cdrId,
  };
}

function decemberMockCalls(): StoredCall[] {
  return [
    mockCall({
      id: "M01",
      startedAt: "2026-12-03T05:00:00.000Z",
      callerNumber: "919800000001",
      callerName: "Mock Caller A",
      careLine: "ivf_fertility",
      bookedOnCall: true,
      outcome: "booked on call",
      summary: "IVF cost enquiry, booked consultation",
    }),
    mockCall({
      id: "M02",
      startedAt: "2026-12-05T08:30:00.000Z",
      callerNumber: "919800000002",
      patientType: "returning",
      category: "report follow-up",
      summary: "Asked for blood test results",
      outcome: "resolved",
    }),
    mockCall({
      id: "M03",
      startedAt: "2026-12-09T06:15:00.000Z",
      callerNumber: "919800000003",
      category: "new pregnancy/delivery",
      bookedOnCall: true,
      outcome: "booked on call",
      attended: true,
      summary: "Delivery package enquiry, booked",
    }),
    mockCall({
      id: "M04",
      startedAt: "2026-12-11T09:00:00.000Z",
      callerNumber: "919800000004",
      handledWell: "partial",
      notBookedReason: "price",
      followUpNeeded: true,
      summary: "Found IVF price high, will discuss with family",
      outcome: "callback promised",
    }),
    mockCall({
      id: "M05",
      startedAt: "2026-12-15T04:45:00.000Z",
      callerNumber: "919800000005",
      callerName: "Mock Caller E",
      category: "new pregnancy/delivery",
      bookedOnCall: true,
      rotaFlag: "green",
      summary: "New pregnancy enquiry, booked with duty doctor",
    }),
    mockCall({
      id: "M06",
      startedAt: "2026-12-16T07:20:00.000Z",
      callerNumber: "919800000006",
      patientType: "returning",
      careLine: "ivf_fertility",
      handledWell: "no",
      flaggedForReview: true,
      followUpNeeded: true,
      notBookedReason: "no slot offered",
      summary: "Returning IVF patient not offered a slot",
    }),
    mockCall({
      id: "M07",
      startedAt: "2026-12-18T05:10:00.000Z",
      callerNumber: "919800000007",
      disposition: "NO ANSWER",
      missed: true,
      missedReturned: false,
      category: null,
      patientType: "unknown",
      careLine: "unknown",
      handledWell: null,
      summary: null,
    }),
    mockCall({
      id: "M08",
      startedAt: "2026-12-18T10:40:00.000Z",
      callerNumber: "919800000008",
      bookedOnCall: true,
      patientType: "returning",
      summary: "Rescheduled to booked appointment",
    }),
    mockCall({
      id: "M09",
      startedAt: "2026-12-20T04:30:00.000Z",
      callerNumber: "919800000009",
      callerName: "Mock Caller I",
      category: "new pregnancy/delivery",
      bookedOnCall: true,
      rotaFlag: "green",
      summary: "Delivery enquiry, booked 3 pm slot",
    }),
    mockCall({
      id: "M10",
      startedAt: "2026-12-20T06:05:00.000Z",
      callerNumber: "919800000010",
      careLine: "ivf_fertility",
      handledWell: "partial",
      followUpNeeded: true,
      notBookedReason: "wanted to discuss with family",
      summary: "IVF enquiry, asked for callback after talking to husband",
    }),
    mockCall({
      id: "M11",
      startedAt: "2026-12-20T09:50:00.000Z",
      callerNumber: "919800000011",
      patientType: "returning",
      category: "report follow-up",
      summary: "Report follow-up, results explained",
    }),
    mockCall({
      id: "M12",
      startedAt: "2026-12-20T12:15:00.000Z",
      callerNumber: "919800000012",
      category: "new pregnancy/delivery",
      handledWell: "no",
      flaggedForReview: true,
      rotaFlag: "red",
      notBookedReason: "wanted a specific doctor or date not available",
      summary: "Pregnancy enquiry, wrong doctor recommended, caller did not book",
    }),
  ];
}

function pdfPageCount(pdf: Buffer): number {
  return pdf.toString("latin1").split("/Type /Page ").length - 1;
}

describe("service sections", () => {
  it("classifies each call into exactly one section, with report collection first and summary over a default care line", () => {
    const calls = decemberMockCalls();
    const byId = Object.fromEntries(calls.map((call) => [call.id, classifyService(call)]));
    assert.equal(byId.M01, "ivf_fertility");
    assert.equal(byId.M02, "report_collection");
    assert.equal(byId.M03, "pregnancy_delivery");
    assert.equal(byId.M04, "ivf_fertility");
    assert.equal(byId.M05, "pregnancy_delivery");
    assert.equal(byId.M06, "ivf_fertility");
    assert.equal(byId.M07, "missed_no_category");
    assert.equal(byId.M08, "pregnancy_delivery");
    assert.equal(byId.M11, "report_collection");
    assert.equal(byId.M12, "pregnancy_delivery");
    const buckets = new Set(calls.map((call) => classifyService(call)));
    assert.equal(calls.length, 12);
    assert.equal(buckets.size, 4);

    const ivfResults = mockCall({
      id: "results-ivf",
      startedAt: "2026-12-20T05:00:00.000Z",
      careLine: "ivf_fertility",
      patientType: "returning",
      summary: "Asked for blood test results",
    });
    assert.equal(classifyService(ivfResults), "report_collection");

    const priceFromSummary = mockCall({
      id: "price-from-summary",
      startedAt: "2026-12-11T09:00:00.000Z",
      summary: "Found IVF price high, will discuss with family",
    });
    assert.equal(classifyService(priceFromSummary), "ivf_fertility");
    assert.match(describeCaller(priceFromSummary), /IVF\/fertility/);
    assert.equal(describeCaller(priceFromSummary).includes("pregnancy"), false);

    const missedWithSummary = mockCall({
      id: "missed-ivf-words",
      startedAt: "2026-12-18T05:10:00.000Z",
      missed: true,
      missedReturned: false,
      category: null,
      careLine: "unknown",
      summary: "IVF enquiry, caller hung up",
    });
    assert.equal(classifyService(missedWithSummary), "missed_no_category");

    const paediatric = mockCall({
      id: "paed-1",
      startedAt: "2026-12-20T05:00:00.000Z",
      summary: "Paediatric fever enquiry",
    });
    assert.equal(classifyService(paediatric), "paediatrics_others");
    assert.equal(describeCaller(calls.find((call) => call.id === "M02")!), "Returning, Report collection");
    assert.equal(describeCaller(calls.find((call) => call.id === "M11")!), "Returning, Report collection");
  });

  it("reconciles the four sections plus uncategorised missed calls to calls analysed", () => {
    writeCallHistory(decemberMockCalls());
    const daily = buildDirectorReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    const weekly = buildDirectorReport("weekly", new Date("2026-12-21T03:30:00.000Z"));
    const monthly = buildDirectorReport("monthly", new Date("2027-01-01T03:30:00.000Z"));

    const expectSections = (
      report: ReturnType<typeof buildDirectorReport>,
      expected: Record<string, { calls: number; booked: number; bookingRate: string }>,
      missed: number
    ) => {
      const total =
        report.serviceSections.reduce((sum, section) => sum + section.calls, 0) + report.missedNoCategory;
      assert.equal(total, report.callsAnalysed);
      assert.equal(report.missedNoCategory, missed);
      for (const section of report.serviceSections) {
        const want = expected[section.id];
        assert.ok(want, section.id);
        assert.equal(section.calls, want.calls, section.id);
        assert.equal(section.booked, want.booked, section.id);
        assert.equal(section.bookingRate, want.bookingRate, section.id);
      }
      assert.equal(report.serviceSections.find((section) => section.id === "paediatrics_others")?.calls, 0);
    };

    expectSections(
      daily,
      {
        ivf_fertility: { calls: 1, booked: 0, bookingRate: "0%" },
        pregnancy_delivery: { calls: 2, booked: 1, bookingRate: "50%" },
        paediatrics_others: { calls: 0, booked: 0, bookingRate: "n/a" },
        report_collection: { calls: 1, booked: 0, bookingRate: "0%" },
      },
      0
    );
    expectSections(
      weekly,
      {
        ivf_fertility: { calls: 2, booked: 0, bookingRate: "0%" },
        pregnancy_delivery: { calls: 4, booked: 3, bookingRate: "75%" },
        paediatrics_others: { calls: 0, booked: 0, bookingRate: "n/a" },
        report_collection: { calls: 1, booked: 0, bookingRate: "0%" },
      },
      1
    );
    expectSections(
      monthly,
      {
        ivf_fertility: { calls: 4, booked: 1, bookingRate: "25%" },
        pregnancy_delivery: { calls: 5, booked: 4, bookingRate: "80%" },
        paediatrics_others: { calls: 0, booked: 0, bookingRate: "n/a" },
        report_collection: { calls: 2, booked: 0, bookingRate: "0%" },
      },
      1
    );
    assert.equal(daily.callsAnalysed, 4);
    assert.equal(weekly.callsAnalysed, 8);
    assert.equal(monthly.callsAnalysed, 12);
    assert.equal(monthly.commentary.includes("versus not available"), false);
    assert.match(monthly.commentary, /November 2026 had no calls, so there is no comparison/);
    const m04 = monthly.importantCallDetails.find((call) => call.summary.includes("IVF price"));
    assert.match(m04?.callerType ?? "", /IVF\/fertility/);
    assert.equal((m04?.callerType ?? "").includes("pregnancy"), false);
  });

  it("keeps each mock director PDF to 2 pages and shows a zero service section", async () => {
    writeCallHistory(decemberMockCalls());
    const now = new Date("2026-12-21T03:30:00.000Z");
    const month = new Date("2027-01-01T03:30:00.000Z");
    for (const [kind, at] of [
      ["daily", now],
      ["weekly", now],
      ["monthly", month],
    ] as const) {
      const result = await buildScorecardPeriodReport(kind, at);
      assert.equal(result.available, true);
      if (!result.available) return;
      const pdf = buildScorecardReportPdf(result.report, { mockData: true });
      assert.equal(pdfPageCount(pdf), 2, kind);
      const text = pdf.toString("latin1");
      assert.equal(text.includes("MOCK DATA"), true, kind);
      assert.equal(text.includes("Paediatrics and others"), true, kind);
      assert.equal(text.includes("Report collection"), true, kind);
      assert.equal(text.includes("Missed, no category"), true, kind);
      if (kind === "daily") {
        assert.equal(text.includes("Performance against the previous period"), false);
      } else {
        assert.equal(text.includes("Performance against the previous period"), true, kind);
      }
    }
  });
});
