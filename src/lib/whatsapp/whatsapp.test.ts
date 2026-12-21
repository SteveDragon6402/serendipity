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
    assert.equal(period.label, "20/12/2026");
  });

  it("keeps the still-open morning before 8AM IST on the previous hospital day", () => {
    // 21 Dec 2026 07:30 IST = 02:00 UTC
    const now = new Date("2026-12-21T02:00:00.000Z");
    const period = previousClosedHospitalDay(now);
    assert.equal(period.label, "19/12/2026");
  });

  it("uses Monday 8AM IST as the default week boundary", () => {
    // Monday 21 Dec 2026 09:00 IST
    const now = new Date("2026-12-21T03:30:00.000Z");
    const period = previousClosedHospitalWeek(now, 1);
    assert.equal(period.startIst, "2026-12-14T08:00:00+05:30");
    assert.equal(period.endIst, "2026-12-21T08:00:00+05:30");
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
  it("builds from stored calls and marks an empty extract incomplete", async () => {
    const result = await buildScorecardPeriodReport("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.available, true);
    if (result.available) {
      assert.equal(result.report.complete, false);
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

  it("writes a local payload and records a blocked status when the period extract is incomplete", async () => {
    const result = await dispatchDirectorReports("daily", new Date("2026-12-21T03:30:00.000Z"));
    assert.equal(result.sendEnabled, false);
    assert.equal(result.liveSendAttempted, false);
    assert.equal(result.scorecardAvailable, true);
    assert.ok(result.records.length >= 1);
    assert.equal(result.records[0]?.status, "blocked");
    const dryRunPath = result.records[0]?.dryRunPath;
    assert.ok(dryRunPath);
    const payload = JSON.parse(readFileSync(dryRunPath!, "utf8")) as {
      liveSendAttempted: boolean;
      payload: { type: string; template: { name: string } };
    };
    assert.equal(payload.liveSendAttempted, false);
    assert.equal(payload.payload.type, "template");
    assert.equal(payload.payload.template.name, "ihr_daily_call_report");
    const components = (
      JSON.parse(readFileSync(dryRunPath!, "utf8")) as {
        payload: { template: { components: Array<{ type: string }> } };
      }
    ).payload.template.components;
    assert.equal(components[0]?.type, "header");
    assert.equal(components[1]?.type, "body");
    assert.ok(failedDeliveries().some((row) => row.status === "blocked"));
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
