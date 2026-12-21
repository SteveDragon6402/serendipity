import { NextResponse } from "next/server";
import { runCollector } from "@/lib/calls/collector/run";
import { readCollectorRuns } from "@/lib/calls/history/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

export async function GET() {
  const runs = readCollectorRuns();
  return NextResponse.json({
    lastRun: runs.at(-1) ?? null,
    runs: runs.slice(-10).reverse(),
  });
}

export async function POST() {
  const run = await runCollector();
  return NextResponse.json({ run });
}
