import { readFileSync } from "fs";
import { NextRequest, NextResponse } from "next/server";
import { buildDirectorReport } from "@/lib/calls/reports/director";
import type { ReportKind } from "@/lib/calls/reports/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: ReportKind[] = ["daily", "weekly", "monthly"];

export async function GET(req: NextRequest) {
  const kindParam = req.nextUrl.searchParams.get("kind") ?? "daily";
  const kind = KINDS.includes(kindParam as ReportKind) ? (kindParam as ReportKind) : "daily";
  const report = buildDirectorReport(kind);
  if (!report.callLogExportPath) {
    return NextResponse.json({ error: "No period export was written." }, { status: 404 });
  }
  const csv = readFileSync(report.callLogExportPath);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="call-log-${kind}.csv"`,
    },
  });
}
