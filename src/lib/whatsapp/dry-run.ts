import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import type { DirectorPeriodReport } from "@/lib/calls/reports/director";
import type { ReportKind } from "@/lib/calls/reports/types";
import { readWhatsAppConfig } from "./config";
import type { WhatsAppTemplatePayload } from "./templates";

export type DryRunRecord = {
  writtenAt: string;
  kind: ReportKind;
  directorId: string;
  sendEnabled: boolean;
  liveSendAttempted: false;
  scorecardAvailable: boolean;
  attachmentPath: string | null;
  directorReport: DirectorPeriodReport | null;
  payload: WhatsAppTemplatePayload;
  notes: string[];
};

export function writeDryRunPayload(record: DryRunRecord): string {
  const dir = path.join(readWhatsAppConfig().dataDir, "dry-run");
  mkdirSync(dir, { recursive: true });
  const stamp = record.writtenAt.replace(/[:.]/g, "-");
  const file = path.join(dir, `${stamp}-${record.kind}-${record.directorId}.json`);
  writeFileSync(file, JSON.stringify(record, null, 2));
  return file;
}
