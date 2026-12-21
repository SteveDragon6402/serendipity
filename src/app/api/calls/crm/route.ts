import { NextRequest, NextResponse } from "next/server";
import { crmDirectorySize, lookupCaller } from "@/lib/calls/crm/lookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const phone = req.nextUrl.searchParams.get("phone")?.trim() ?? "";
  if (!phone) {
    return NextResponse.json({
      directorySize: crmDirectorySize(),
      lookup: null,
    });
  }
  return NextResponse.json({
    directorySize: crmDirectorySize(),
    lookup: lookupCaller(phone),
  });
}
