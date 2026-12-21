import { existsSync, readFileSync } from "fs";
import path from "path";
import type { ReportKind } from "@/lib/calls/reports/types";
import { readWhatsAppConfig } from "./config";

export type DirectorRecipient = {
  id: string;
  name: string;
  phoneE164: string;
  optedIn: boolean;
  reports: ReportKind[];
};

type DirectorsFile = {
  directors?: Array<{
    id?: string;
    name?: string;
    phoneE164?: string;
    optedIn?: boolean;
    reports?: string[];
  }>;
};

const ALL_REPORTS: ReportKind[] = ["daily", "weekly", "monthly"];

function examplePath(): string {
  return path.join(process.cwd(), "config", "whatsapp-directors.example.json");
}

export function loadDirectors(filePath = readWhatsAppConfig().directorsFile): DirectorRecipient[] {
  const chosen = existsSync(filePath) ? filePath : examplePath();
  if (!existsSync(chosen)) return [];
  const parsed = JSON.parse(readFileSync(chosen, "utf8")) as DirectorsFile;
  const rows = Array.isArray(parsed.directors) ? parsed.directors : [];
  return rows.map((row, index) => ({
    id: row.id?.trim() || `director-${index + 1}`,
    name: row.name?.trim() || `Director ${index + 1}`,
    phoneE164: normalizePhone(row.phoneE164 ?? ""),
    optedIn: Boolean(row.optedIn),
    reports: normalizeReports(row.reports),
  }));
}

export function normalizePhone(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function normalizeReports(value: string[] | undefined): ReportKind[] {
  if (!value || value.length === 0) return [...ALL_REPORTS];
  return ALL_REPORTS.filter((kind) => value.includes(kind));
}

export function maskPhone(phone: string): string {
  if (!phone) return "not set";
  if (phone.length <= 4) return "****";
  return `${"*".repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
}

export function directorsForReport(
  kind: ReportKind,
  directors = loadDirectors()
): DirectorRecipient[] {
  return directors.filter((director) => director.reports.includes(kind));
}

export function directorSendBlockReason(director: DirectorRecipient): string | null {
  if (!director.optedIn) return "Director has not opted in";
  if (!director.phoneE164) return "Director WhatsApp number is not set";
  if (director.phoneE164.length < 10) return "Director WhatsApp number is too short";
  return null;
}

export function publicDirectors(directors = loadDirectors()) {
  return directors.map((director) => ({
    id: director.id,
    name: director.name,
    phone: maskPhone(director.phoneE164),
    optedIn: director.optedIn,
    reports: director.reports,
    blockReason: directorSendBlockReason(director),
  }));
}
