import { NextRequest, NextResponse } from "next/server";
import type { ReportKind } from "@/lib/calls/reports/types";
import { dispatchDirectorReports } from "@/lib/whatsapp/dispatch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: ReportKind[] = ["daily", "weekly", "monthly"];

export async function POST(req: NextRequest) {
  let kind: ReportKind = "daily";
  try {
    const body = (await req.json().catch(() => ({}))) as { kind?: string };
    if (body.kind && KINDS.includes(body.kind as ReportKind)) {
      kind = body.kind as ReportKind;
    }
  } catch {
    kind = "daily";
  }
  const result = await dispatchDirectorReports(kind, new Date());
  return NextResponse.json({
    ...result,
    note: "Dry-run only unless WHATSAPP_SEND_ENABLED=true and credentials, templates, opt-in, and a scorecard report are all present.",
  });
}
