import { NextRequest, NextResponse } from "next/server";
import { resolveQueryToRecommendations } from "@/lib/books/lookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { query?: string };
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }
    const result = await resolveQueryToRecommendations(query);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Recommendation failed";
    console.error(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
