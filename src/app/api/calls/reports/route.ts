import { NextRequest, NextResponse } from "next/server";
import { buildDirectorReport } from "@/lib/calls/reports/director";
import type { ReportKind } from "@/lib/calls/reports/types";
import { SCORECARD_WORKBOOK_MISSING } from "@/lib/calls/reports/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: ReportKind[] = ["daily", "weekly", "monthly"];

export async function GET(req: NextRequest) {
  const kindParam = req.nextUrl.searchParams.get("kind") ?? "daily";
  const kind = KINDS.includes(kindParam as ReportKind) ? (kindParam as ReportKind) : "daily";
  const report = buildDirectorReport(kind);
  return NextResponse.json({
    report,
    workbookNote: SCORECARD_WORKBOOK_MISSING,
  });
}
