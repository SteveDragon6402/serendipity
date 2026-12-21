import type { ReportKind, ScorecardPeriodReport, ScorecardReportUnavailable } from "@/lib/calls/reports/types";

export type WhatsAppTemplatePayload = {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "template";
  template: {
    name: string;
    language: { code: string };
    components: Array<Record<string, unknown>>;
  };
};

/**
 * Proposed utility-template body. Submit these exact texts to Meta.
 * {{1}} period, {{2}} total, {{3}} answered, {{4}} missed, {{5}} note.
 */
export const PROPOSED_TEMPLATE_BODIES: Record<ReportKind, string> = {
  daily:
    "IHR Guwahati daily director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached.",
  weekly:
    "IHR Guwahati weekly director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached.",
  monthly:
    "IHR Guwahati monthly director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached.",
};

export function bodyVariablesFromReport(
  report: ScorecardPeriodReport | null,
  unavailable: ScorecardReportUnavailable | null
): [string, string, string, string, string] {
  if (!report) {
    const period = unavailable?.period.label ?? "unavailable";
    return [period, "unavailable", "unavailable", "unavailable", unavailable?.reason ?? "Report unavailable"];
  }
  const director = report.director;
  const note = report.complete
    ? (director?.commentary || report.exceptions[0] || "No flagged calls noted.").slice(0, 1024)
    : report.incompleteReason ?? "Report incomplete.";
  return [
    report.period.label,
    countText(director?.callsAnalysed ?? report.counts.totalCalls),
    director ? String(director.booked) : "unavailable",
    director?.bookingRate ?? "unavailable",
    note,
  ];
}

function countText(value: number | null): string {
  return value === null ? "unavailable" : String(value);
}

export function buildTemplatePayload(options: {
  to: string;
  kind: ReportKind;
  templateName: string;
  language: string;
  documentMediaId: string | null;
  documentFilename: string | null;
  body: [string, string, string, string, string];
}): WhatsAppTemplatePayload {
  const components: Array<Record<string, unknown>> = [];
  if (options.documentMediaId && options.documentFilename) {
    components.push({
      type: "header",
      parameters: [
        {
          type: "document",
          document: {
            id: options.documentMediaId,
            filename: options.documentFilename,
          },
        },
      ],
    });
  } else if (options.documentFilename) {
    components.push({
      type: "header",
      parameters: [
        {
          type: "document",
          document: {
            id: "DRY_RUN_MEDIA_ID",
            filename: options.documentFilename,
          },
        },
      ],
    });
  }
  components.push({
    type: "body",
    parameters: options.body.map((text) => ({ type: "text", text })),
  });
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: options.to,
    type: "template",
    template: {
      name: options.templateName,
      language: { code: options.language },
      components,
    },
  };
}
