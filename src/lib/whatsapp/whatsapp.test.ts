import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  previousClosedHospitalDay,
  previousClosedHospitalMonth,
  previousClosedHospitalWeek,
} from "../calls/reports/period";
import {
  attachmentFileName,
  buildScorecardReportPdf,
  buildScorecardReportXlsx,
} from "../calls/reports/artifacts";
import {
  buildScorecardPeriodReport,
  clearScorecardReportBuilder,
  registerScorecardReportBuilder,
} from "../calls/reports/builder";
import { setWhatsAppFetchForTests, sendWhatsAppTemplate } from "./cloud-api";
import { writeCallHistory } from "../calls/history/store";
import { dispatchDirectorReports } from "./dispatch";
import { failedDeliveries } from "./delivery-store";
import { dueReportKinds } from "./scheduler";

const dataDir = mkdtempSync(path.join(tmpdir(), "whatsapp-reports-"));
const recordsDir = mkdtempSync(path.join(tmpdir(), "whatsapp-calls-"));

before(() => {
  process.env.WHATSAPP_DATA_DIR = dataDir;
  process.env.CALL_RECORDS_DIR = recordsDir;
  process.env.WHATSAPP_SEND_ENABLED = "false";
  process.env.WHATSAPP_DIRECTORS_FILE = path.join(process.cwd(), "config", "whatsapp-directors.json");
  setWhatsAppFetchForTests(async () => {
    throw new Error("Live WhatsApp fetch must not run during tests");
  });
});

after(() => {
  setWhatsAppFetchForTests(null);
  rmSync(dataDir, { recursive: true, force: true });
  rmSync(recordsDir, { recursive: true, force: true });
});

describe("hospital periods", () => {
  it("closes the previous 8AM–8AM IST day after 8AM IST", () => {
    // 21 Dec 2026 09:00 IST = 03:30 UTC
    const now = new Date("2026-12-21T03:30:00.000Z");
    const period = previousClosedHospitalDay(now);
    assert.equal(period.startIst, "2026-12-20T08:00:00+05:30");
    assert.equal(period.endIst, "2026-12-21T08:00:00+05:30");
    assert.equal(period.label, "20 December 2026");
  });

  it("keeps the still-open morning before 8AM IST on the previous hospital day", () => {
    // 21 Dec 2026 07:30 IST = 02:00 UTC
    const now = new Date("2026-12-21T02:00:00.000Z");
    const period = previousClosedHospitalDay(now);
    assert.equal(period.label, "19 December 2026");
  });

  it("uses Monday 8AM IST as the default week boundary", () => {
    // Monday 21 Dec 2026 09:00 IST
    const now = new Date("2026-12-21T03:30:00.000Z");
    const period = previousClosedHospitalWeek(now, 1);
    assert.equal(period.startIst, "2026-12-14T08:00:00+05:30");
    assert.equal(period.endIst, "2026-12-21T08:00:00+05:30");
    assert.equal(period.label, "14 December 2026 to 20 December 2026");
  });

  it("closes the previous calendar month after 1st 8AM IST", () => {
    const now = new Date("2026-12-01T03:30:00.000Z");
    const period = previousClosedHospitalMonth(now);
    assert.equal(period.label, "November 2026");
    assert.equal(period.startIst, "2026-11-01T08:00:00+05:30");
    assert.equal(period.endIst, "2026-12-01T08:00:00+05:30");
  });
});

describe("director report builder", () => {
  it("builds from stored calls and says when a period has no stored calls", async () => {
    const result = await buildScorecardPeriodReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.available, true);
    if (result.available) {
      assert.equal(result.report.complete, false);
      assert.equal(result.report.incompleteReason, "There are no stored calls for this period.");
      assert.ok(result.report.director);
    }
  });
});

describe("whatsapp dry-run", () => {
  it("refuses a live Cloud API send while sending is off", async () => {
    await assert.rejects(
      () =>
        sendWhatsAppTemplate({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: "910000000000",
          type: "template",
          template: {
            name: "ihr_daily_call_report",
            language: { code: "en" },
            components: [],
          },
        }),
      /live send is off/i
    );
  });

  it("writes a director report and says when the period has no stored calls", async () => {
    const result = await dispatchDirectorReports("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.sendEnabled, false);
    assert.equal(result.liveSendAttempted, false);
    assert.equal(result.scorecardAvailable, true);
    assert.ok(result.records.length >= 1);
    assert.equal(result.records[0]?.status, "skipped");
    const dryRunPath = result.records[0]?.dryRunPath;
    assert.ok(dryRunPath);
    const payload = JSON.parse(readFileSync(dryRunPath!, "utf8")) as {
      liveSendAttempted: boolean;
      directorReport: { callsAnalysed: number; commentary: string } | null;
      attachmentPath: string | null;
      notes: string[];
      payload: { type: string; template: { name: string; components: Array<{ type: string }> } };
    };
    assert.equal(payload.liveSendAttempted, false);
    assert.equal(payload.payload.type, "template");
    assert.equal(payload.payload.template.name, "ihr_daily_call_report");
    assert.equal(payload.payload.template.components[0]?.type, "header");
    assert.equal(payload.payload.template.components[1]?.type, "body");
    assert.equal(payload.directorReport?.callsAnalysed, 0);
    assert.match(payload.directorReport?.commentary ?? "", /no stored calls/i);
    assert.ok(payload.attachmentPath?.endsWith(".pdf"));
    assert.ok(payload.notes.some((note) => /no stored calls/i.test(note)));
    assert.equal(failedDeliveries().length, 0);
  });

  it("writes the daily director headlines and PDF when stored calls exist", async () => {
    writeCallHistory([
      {
        id: "stored-1",
        startedAt: "2026-12-20T04:10:00.000Z",
        endedAt: null,
        direction: "inbound",
        durationSeconds: 140,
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
      },
    ]);
    const result = await dispatchDirectorReports("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.liveSendAttempted, false);
    const dryRunPath = result.records[0]?.dryRunPath;
    assert.ok(dryRunPath);
    const payload = JSON.parse(readFileSync(dryRunPath!, "utf8")) as {
      directorReport: {
        callsAnalysed: number;
        enquiries: number;
        booked: number;
        bookingRate: string;
        importantCalls: string[];
      } | null;
      attachmentPath: string | null;
      payload: { template: { components: Array<{ type: string; parameters: Array<{ text?: string }> }> } };
    };
    assert.equal(payload.directorReport?.callsAnalysed, 1);
    assert.equal(payload.directorReport?.enquiries, 1);
    assert.equal(payload.directorReport?.booked, 1);
    assert.equal(payload.directorReport?.bookingRate, "100%");
    assert.ok((payload.directorReport?.importantCalls.length ?? 0) <= 3);
    assert.ok(payload.attachmentPath?.endsWith(".pdf"));
    const body = payload.payload.template.components.find((part) => part.type === "body");
    assert.equal(body?.parameters[1]?.text, "1");
    writeCallHistory([]);
  });

  it("builds PDF and XLSX attachments from a registered scorecard report", async () => {
    registerScorecardReportBuilder({
      isAvailable: () => true,
      build: async (kind, period) => ({
        available: true,
        report: {
          kind,
          period,
          complete: true,
          incompleteReason: null,
          counts: {
            totalCalls: 12,
            answered: 10,
            missed: 2,
            enquiry: 7,
            reportFollowUp: 3,
            rotaAmber: 1,
            rotaRed: 0,
            previousPeriodTotalCalls: 9,
          },
          categoryCounts: [{ name: "enquiry", count: 7 }],
          exceptions: ["One amber rota flag"],
          previousPeriodComparison: "Up from 9 calls last month",
          workbookPath: "data/call-records/exports/call-log-latest.csv",
          callLogHeaders: ["Date", "Category"],
          callLogRows: [["20/12/2026", "enquiry"]],
          director: null,
        },
      }),
    });
    try {
      const result = await dispatchDirectorReports("daily", new Date("2026-12-21T03:30:00.000Z"));
      assert.equal(result.scorecardAvailable, true);
      assert.equal(result.liveSendAttempted, false);
      assert.equal(result.records[0]?.status, "skipped");
      assert.ok(result.records[0]?.attachmentPath?.endsWith(".pdf"));
      const report = {
        kind: "daily" as const,
        period: {
          kind: "daily" as const,
          startIst: "2026-12-20T08:00:00+05:30",
          endIst: "2026-12-21T08:00:00+05:30",
          label: "20/12/2026",
        },
        complete: true,
        incompleteReason: null,
        counts: {
          totalCalls: 12,
          answered: 10,
          missed: 2,
          enquiry: 7,
          reportFollowUp: 3,
          rotaAmber: 1,
          rotaRed: 0,
          previousPeriodTotalCalls: null,
        },
        categoryCounts: [{ name: "enquiry", count: 7 }],
        exceptions: [],
        previousPeriodComparison: null,
        workbookPath: null,
        callLogHeaders: ["Date"],
        callLogRows: [["20/12/2026"]],
        director: null,
      };
      const pdf = buildScorecardReportPdf(report);
      const xlsx = buildScorecardReportXlsx(report);
      assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
      assert.equal(xlsx.subarray(0, 2).toString(), "PK");
      assert.match(attachmentFileName(report, "pdf"), /daily-call-scorecard/);
    } finally {
      clearScorecardReportBuilder();
    }
  });

  it("marks the daily report due after 8AM IST", () => {
    const due = dueReportKinds(new Date("2026-12-21T03:30:00.000Z"));
    assert.ok(due.includes("daily"));
  });
});
