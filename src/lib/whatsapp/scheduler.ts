import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import {
  clockToMinutes,
  istMinutesSinceMidnight,
  toIstParts,
} from "@/lib/calls/reports/period";
import type { ReportKind } from "@/lib/calls/reports/types";
import { readWhatsAppConfig } from "./config";
import { dispatchDirectorReports } from "./dispatch";

type SchedulerState = {
  lastRun: Partial<Record<ReportKind, string>>;
};

let timer: ReturnType<typeof setInterval> | null = null;
let ticking = false;

function statePath(): string {
  return path.join(readWhatsAppConfig().dataDir, "scheduler-state.json");
}

function readState(): SchedulerState {
  const file = statePath();
  if (!existsSync(file)) return { lastRun: {} };
  try {
    return JSON.parse(readFileSync(file, "utf8")) as SchedulerState;
  } catch {
    return { lastRun: {} };
  }
}

function writeState(state: SchedulerState): void {
  mkdirSync(readWhatsAppConfig().dataDir, { recursive: true });
  writeFileSync(statePath(), JSON.stringify(state, null, 2));
}

function istDateKey(now: Date): string {
  const p = toIstParts(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function dueReportKinds(now = new Date()): ReportKind[] {
  const config = readWhatsAppConfig();
  const parts = toIstParts(now);
  const minutes = istMinutesSinceMidnight(now);
  const due: ReportKind[] = [];

  if (minutes >= clockToMinutes(config.dailySendAt)) {
    due.push("daily");
  }
  if (
    parts.weekday === config.weeklySendWeekday &&
    minutes >= clockToMinutes(config.weeklySendAt)
  ) {
    due.push("weekly");
  }
  if (
    parts.day === config.monthlySendDay &&
    minutes >= clockToMinutes(config.monthlySendAt)
  ) {
    due.push("monthly");
  }
  return due;
}

export async function runDueWhatsAppReports(now = new Date()): Promise<ReportKind[]> {
  const state = readState();
  const today = istDateKey(now);
  const ran: ReportKind[] = [];
  for (const kind of dueReportKinds(now)) {
    if (state.lastRun[kind] === today) continue;
    await dispatchDirectorReports(kind, now);
    state.lastRun[kind] = today;
    ran.push(kind);
  }
  if (ran.length) writeState(state);
  return ran;
}

export function startWhatsAppScheduler(): void {
  const config = readWhatsAppConfig();
  if (!config.schedulerEnabled) return;
  if (timer) return;
  const tick = async () => {
    if (ticking) return;
    ticking = true;
    try {
      await runDueWhatsAppReports(new Date());
    } catch (error) {
      console.error("WhatsApp scheduler tick failed", error);
    } finally {
      ticking = false;
    }
  };
  void tick();
  timer = setInterval(() => {
    void tick();
  }, 60_000);
  timer.unref?.();
}

export function stopWhatsAppScheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
