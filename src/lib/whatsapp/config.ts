import path from "path";
import {
  clampDailySendClock,
  parseClock,
} from "@/lib/calls/reports/period";
import type { ReportKind } from "@/lib/calls/reports/types";

export type AttachmentFormat = "pdf" | "xlsx";

export type WhatsAppRuntimeConfig = {
  sendEnabled: boolean;
  schedulerEnabled: boolean;
  accessToken: string | null;
  phoneNumberId: string | null;
  businessAccountId: string | null;
  appSecret: string | null;
  verifyToken: string | null;
  graphApiVersion: string;
  templateLanguage: string;
  templates: Record<ReportKind, string>;
  attachmentFormat: AttachmentFormat;
  directorsFile: string;
  dailySendAt: { hour: number; minute: number };
  weeklySendAt: { hour: number; minute: number };
  weeklySendWeekday: number;
  monthlySendAt: { hour: number; minute: number };
  monthlySendDay: number;
  weekStartsOn: number;
  dataDir: string;
};

function env(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function envFlag(name: string): boolean {
  return process.env[name]?.trim().toLowerCase() === "true";
}

function envInt(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Live Cloud API sends stay off unless WHATSAPP_SEND_ENABLED=true. */
export function isWhatsAppSendEnabled(): boolean {
  return envFlag("WHATSAPP_SEND_ENABLED");
}

export function readWhatsAppConfig(): WhatsAppRuntimeConfig {
  const daily = clampDailySendClock(parseClock(env("WHATSAPP_DAILY_SEND_AT") ?? undefined, "08:15"));
  const weekly = parseClock(env("WHATSAPP_WEEKLY_SEND_AT") ?? undefined, "08:20");
  const monthly = parseClock(env("WHATSAPP_MONTHLY_SEND_AT") ?? undefined, "08:30");
  const format = env("WHATSAPP_ATTACHMENT_FORMAT") === "xlsx" ? "xlsx" : "pdf";
  return {
    sendEnabled: isWhatsAppSendEnabled(),
    schedulerEnabled: envFlag("WHATSAPP_SCHEDULER_ENABLED"),
    accessToken: env("WHATSAPP_ACCESS_TOKEN"),
    phoneNumberId: env("WHATSAPP_PHONE_NUMBER_ID"),
    businessAccountId: env("WHATSAPP_BUSINESS_ACCOUNT_ID"),
    appSecret: env("WHATSAPP_APP_SECRET"),
    verifyToken: env("WHATSAPP_VERIFY_TOKEN"),
    graphApiVersion: env("WHATSAPP_GRAPH_API_VERSION") ?? "v21.0",
    templateLanguage: env("WHATSAPP_TEMPLATE_LANGUAGE") ?? "en",
    templates: {
      daily: env("WHATSAPP_TEMPLATE_DAILY") ?? "ihr_daily_call_report",
      weekly: env("WHATSAPP_TEMPLATE_WEEKLY") ?? "ihr_weekly_call_report",
      monthly: env("WHATSAPP_TEMPLATE_MONTHLY") ?? "ihr_monthly_call_report",
    },
    attachmentFormat: format,
    directorsFile:
      env("WHATSAPP_DIRECTORS_FILE") ??
      path.join(process.cwd(), "config", "whatsapp-directors.json"),
    dailySendAt: daily,
    weeklySendAt: weekly,
    weeklySendWeekday: envInt("WHATSAPP_WEEKLY_SEND_WEEKDAY", 1, 0, 6),
    monthlySendAt: monthly,
    monthlySendDay: envInt("WHATSAPP_MONTHLY_SEND_DAY", 1, 1, 28),
    weekStartsOn: envInt("WHATSAPP_WEEK_STARTS_ON", 1, 0, 6),
    dataDir: env("WHATSAPP_DATA_DIR") ?? path.join(process.cwd(), "data", "whatsapp"),
  };
}

export function missingLiveSendPrerequisites(config = readWhatsAppConfig()): string[] {
  const missing: string[] = [];
  if (!config.sendEnabled) missing.push("WHATSAPP_SEND_ENABLED is not true");
  if (!config.accessToken) missing.push("WHATSAPP_ACCESS_TOKEN");
  if (!config.phoneNumberId) missing.push("WHATSAPP_PHONE_NUMBER_ID");
  if (!config.templates.daily) missing.push("WHATSAPP_TEMPLATE_DAILY");
  if (!config.templates.weekly) missing.push("WHATSAPP_TEMPLATE_WEEKLY");
  if (!config.templates.monthly) missing.push("WHATSAPP_TEMPLATE_MONTHLY");
  return missing;
}

export function publicWhatsAppStatus(config = readWhatsAppConfig()) {
  return {
    sendEnabled: config.sendEnabled,
    schedulerEnabled: config.schedulerEnabled,
    credentialsPresent: Boolean(config.accessToken && config.phoneNumberId),
    phoneNumberIdPresent: Boolean(config.phoneNumberId),
    businessAccountIdPresent: Boolean(config.businessAccountId),
    webhookSecretPresent: Boolean(config.appSecret && config.verifyToken),
    templateLanguage: config.templateLanguage,
    templates: config.templates,
    attachmentFormat: config.attachmentFormat,
    dailySendAt: `${pad(config.dailySendAt.hour)}:${pad(config.dailySendAt.minute)} IST`,
    weeklySendAt: `${pad(config.weeklySendAt.hour)}:${pad(config.weeklySendAt.minute)} IST`,
    weeklySendWeekday: config.weeklySendWeekday,
    monthlySendAt: `${pad(config.monthlySendAt.hour)}:${pad(config.monthlySendAt.minute)} IST`,
    monthlySendDay: config.monthlySendDay,
    liveSendBlockedReasons: missingLiveSendPrerequisites(config),
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
