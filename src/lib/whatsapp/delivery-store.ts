import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { ReportKind } from "@/lib/calls/reports/types";
import { readWhatsAppConfig } from "./config";

export type DeliveryStatus =
  | "dry_run"
  | "blocked"
  | "skipped"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export type DeliveryRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  kind: ReportKind;
  periodLabel: string;
  directorId: string;
  directorName: string;
  phoneMasked: string;
  status: DeliveryStatus;
  error: string | null;
  whatsappMessageId: string | null;
  dryRunPath: string | null;
  attachmentPath: string | null;
};

type DeliveryLog = {
  records: DeliveryRecord[];
};

function logPath(): string {
  return path.join(readWhatsAppConfig().dataDir, "delivery-log.json");
}

function ensureDir(): void {
  mkdirSync(readWhatsAppConfig().dataDir, { recursive: true });
}

export function readDeliveryLog(): DeliveryRecord[] {
  const file = logPath();
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as DeliveryLog;
    return Array.isArray(parsed.records) ? parsed.records : [];
  } catch {
    return [];
  }
}

function writeDeliveryLog(records: DeliveryRecord[]): void {
  ensureDir();
  const trimmed = records.slice(-500);
  writeFileSync(logPath(), JSON.stringify({ records: trimmed }, null, 2));
}

export function appendDelivery(record: DeliveryRecord): DeliveryRecord {
  const records = readDeliveryLog();
  records.push(record);
  writeDeliveryLog(records);
  return record;
}

export function updateDeliveryByMessageId(
  messageId: string,
  patch: Partial<Pick<DeliveryRecord, "status" | "error">>
): DeliveryRecord | null {
  const records = readDeliveryLog();
  const index = records.findIndex((row) => row.whatsappMessageId === messageId);
  if (index < 0) return null;
  records[index] = {
    ...records[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  writeDeliveryLog(records);
  return records[index];
}

export function latestDeliveries(limit = 50): DeliveryRecord[] {
  return readDeliveryLog().slice(-limit).reverse();
}

export function failedDeliveries(): DeliveryRecord[] {
  return readDeliveryLog().filter((row) => row.status === "failed" || row.status === "blocked");
}

export function newDeliveryId(): string {
  return `wa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
