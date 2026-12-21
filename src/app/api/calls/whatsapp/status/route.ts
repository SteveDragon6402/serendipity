import { NextResponse } from "next/server";
import { isScorecardReportingAvailable } from "@/lib/calls/reports/builder";
import { publicWhatsAppStatus } from "@/lib/whatsapp/config";
import { failedDeliveries, latestDeliveries } from "@/lib/whatsapp/delivery-store";
import { publicDirectors } from "@/lib/whatsapp/directors";
import { dueReportKinds } from "@/lib/whatsapp/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const scorecardAvailable = await isScorecardReportingAvailable();
  return NextResponse.json({
    whatsapp: publicWhatsAppStatus(),
    scorecardAvailable,
    scorecardReason: null,
    directors: publicDirectors(),
    dueNow: dueReportKinds(new Date()),
    deliveries: latestDeliveries(40),
    failures: failedDeliveries().slice(-20).reverse(),
  });
}
