import { NextResponse } from "next/server";
import { isSarvamConfigured, MISSING_KEY_MESSAGE } from "@/lib/calls/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSarvamConfigured();
  return NextResponse.json({
    configured,
    message: configured ? null : MISSING_KEY_MESSAGE,
  });
}
