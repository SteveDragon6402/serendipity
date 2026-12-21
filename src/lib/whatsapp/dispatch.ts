import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import {
  attachmentFileName,
  buildScorecardReportPdf,
  buildScorecardReportXlsx,
} from "@/lib/calls/reports/artifacts";
import { buildScorecardPeriodReport } from "@/lib/calls/reports/builder";
import type { ReportKind } from "@/lib/calls/reports/types";
import { sendWhatsAppTemplate, uploadWhatsAppMedia } from "./cloud-api";
import {
  isWhatsAppSendEnabled,
  missingLiveSendPrerequisites,
  readWhatsAppConfig,
} from "./config";
import {
  appendDelivery,
  newDeliveryId,
  type DeliveryRecord,
  type DeliveryStatus,
} from "./delivery-store";
import {
  directorSendBlockReason,
  directorsForReport,
  maskPhone,
  type DirectorRecipient,
} from "./directors";
import { writeDryRunPayload } from "./dry-run";
import { bodyVariablesFromReport, buildTemplatePayload } from "./templates";

export type DispatchResult = {
  kind: ReportKind;
  sendEnabled: boolean;
  liveSendAttempted: boolean;
  scorecardAvailable: boolean;
  records: DeliveryRecord[];
};

function nowIso(): string {
  return new Date().toISOString();
}

function recordBase(options: {
  kind: ReportKind;
  periodLabel: string;
  director: DirectorRecipient;
  status: DeliveryStatus;
  error: string | null;
  dryRunPath: string | null;
  attachmentPath: string | null;
  whatsappMessageId: string | null;
}): DeliveryRecord {
  const stamp = nowIso();
  return {
    id: newDeliveryId(),
    createdAt: stamp,
    updatedAt: stamp,
    kind: options.kind,
    periodLabel: options.periodLabel,
    directorId: options.director.id,
    directorName: options.director.name,
    phoneMasked: maskPhone(options.director.phoneE164),
    status: options.status,
    error: options.error,
    whatsappMessageId: options.whatsappMessageId,
    dryRunPath: options.dryRunPath,
    attachmentPath: options.attachmentPath,
  };
}

async function writeAttachment(kind: ReportKind, now: Date): Promise<{
  scorecardAvailable: boolean;
  periodLabel: string;
  attachmentPath: string | null;
  filename: string | null;
  mimeType: string | null;
  bytes: Buffer | null;
  reportResult: Awaited<ReturnType<typeof buildScorecardPeriodReport>>;
}> {
  const config = readWhatsAppConfig();
  const reportResult = await buildScorecardPeriodReport(kind, now, config.weekStartsOn);
  if (!reportResult.available) {
    return {
      scorecardAvailable: false,
      periodLabel: reportResult.period.label,
      attachmentPath: null,
      filename: null,
      mimeType: null,
      bytes: null,
      reportResult,
    };
  }
  const report = reportResult.report;
  const dir = path.join(config.dataDir, "artifacts");
  mkdirSync(dir, { recursive: true });
  const pdfName = attachmentFileName(report, "pdf");
  const xlsxName = attachmentFileName(report, "xlsx");
  const pdfPath = path.join(dir, pdfName);
  const xlsxPath = path.join(dir, xlsxName);
  writeFileSync(pdfPath, buildScorecardReportPdf(report));
  writeFileSync(xlsxPath, buildScorecardReportXlsx(report));
  const useXlsx = config.attachmentFormat === "xlsx";
  return {
    scorecardAvailable: true,
    periodLabel: report.period.label,
    attachmentPath: useXlsx ? xlsxPath : pdfPath,
    filename: useXlsx ? xlsxName : pdfName,
    mimeType: useXlsx
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "application/pdf",
    bytes: useXlsx ? buildScorecardReportXlsx(report) : buildScorecardReportPdf(report),
    reportResult,
  };
}

export async function dispatchDirectorReports(
  kind: ReportKind,
  now = new Date()
): Promise<DispatchResult> {
  const config = readWhatsAppConfig();
  const directors = directorsForReport(kind);
  const built = await writeAttachment(kind, now);
  const report = built.reportResult.available ? built.reportResult.report : null;
  const unavailable = built.reportResult.available ? null : built.reportResult;
  const body = bodyVariablesFromReport(report, unavailable);
  const records: DeliveryRecord[] = [];
  const liveAllowed =
    isWhatsAppSendEnabled() && missingLiveSendPrerequisites(config).length === 0;

  const targets =
    directors.length > 0
      ? directors
      : [
          {
            id: "unconfigured",
            name: "No director configured",
            phoneE164: "",
            optedIn: false,
            reports: [kind],
          } satisfies DirectorRecipient,
        ];

  for (const director of targets) {
    const block = directorSendBlockReason(director);
    const plannedFilename =
      built.filename ??
      `ihr-guwahati-${kind}-call-scorecard.${config.attachmentFormat}`;
    const payload = buildTemplatePayload({
      to: director.phoneE164 || "DIRECTOR_PHONE_UNSET",
      kind,
      templateName: config.templates[kind],
      language: config.templateLanguage,
      documentMediaId: null,
      documentFilename: plannedFilename,
      body,
    });

    const notes: string[] = [];
    if (report?.director) {
      notes.push(
        `${report.director.kind} director report for ${report.director.period.label}: ${report.director.callsAnalysed} calls analysed, ${report.director.booked} booked, booking rate ${report.director.bookingRate}.`
      );
    }
    if (report?.incompleteReason) {
      notes.push(report.incompleteReason);
    }
    if (!built.scorecardAvailable) {
      notes.push(unavailable?.reason ?? "Director report could not be built");
    }
    if (!isWhatsAppSendEnabled()) {
      notes.push("WHATSAPP_SEND_ENABLED is not true; dry-run only.");
    }
    if (block) notes.push(block);

    const noStoredCalls = Boolean(report?.incompleteReason);
    const shouldDryRun = !liveAllowed || Boolean(block) || !built.scorecardAvailable || noStoredCalls;
    if (shouldDryRun) {
      const dryRunPath = writeDryRunPayload({
        writtenAt: nowIso(),
        kind,
        directorId: director.id,
        sendEnabled: config.sendEnabled,
        liveSendAttempted: false,
        scorecardAvailable: built.scorecardAvailable,
        attachmentPath: built.attachmentPath,
        directorReport: report?.director ?? null,
        payload,
        notes,
      });
      const status: DeliveryStatus = !built.scorecardAvailable
        ? "blocked"
        : block
          ? "skipped"
          : "dry_run";
      const error = !built.scorecardAvailable
        ? unavailable?.reason ?? "Director report could not be built"
        : block;
      records.push(
        appendDelivery(
          recordBase({
            kind,
            periodLabel: built.periodLabel,
            director,
            status,
            error,
            dryRunPath,
            attachmentPath: built.attachmentPath,
            whatsappMessageId: null,
          })
        )
      );
      continue;
    }

    try {
      let mediaId: string | null = null;
      if (built.bytes && built.filename && built.mimeType) {
        mediaId = await uploadWhatsAppMedia({
          bytes: built.bytes,
          filename: built.filename,
          mimeType: built.mimeType,
        });
      }
      const livePayload = buildTemplatePayload({
        to: director.phoneE164,
        kind,
        templateName: config.templates[kind],
        language: config.templateLanguage,
        documentMediaId: mediaId,
        documentFilename: built.filename,
        body,
      });
      const sent = await sendWhatsAppTemplate(livePayload);
      records.push(
        appendDelivery(
          recordBase({
            kind,
            periodLabel: built.periodLabel,
            director,
            status: "sent",
            error: null,
            dryRunPath: null,
            attachmentPath: built.attachmentPath,
            whatsappMessageId: sent.messageId,
          })
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "WhatsApp send failed";
      const dryRunPath = writeDryRunPayload({
        writtenAt: nowIso(),
        kind,
        directorId: director.id,
        sendEnabled: config.sendEnabled,
        liveSendAttempted: false,
        scorecardAvailable: built.scorecardAvailable,
        attachmentPath: built.attachmentPath,
        directorReport: report?.director ?? null,
        payload,
        notes: [...notes, message],
      });
      records.push(
        appendDelivery(
          recordBase({
            kind,
            periodLabel: built.periodLabel,
            director,
            status: "failed",
            error: message,
            dryRunPath,
            attachmentPath: built.attachmentPath,
            whatsappMessageId: null,
          })
        )
      );
    }
  }

  return {
    kind,
    sendEnabled: config.sendEnabled,
    liveSendAttempted: records.some((row) => row.status === "sent"),
    scorecardAvailable: built.scorecardAvailable,
    records,
  };
}
