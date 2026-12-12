import { NextRequest, NextResponse } from "next/server";
import { findBooksByQuery } from "@/lib/recommend/engine";
import { parseJsonArray } from "@/lib/recommend/scoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!q) return NextResponse.json({ results: [] });
  const results = await findBooksByQuery(q, 8);
  return NextResponse.json({
    results: results.map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      year: b.year,
      indie: b.indie,
      coverUrl: b.coverUrl,
      genres: parseJsonArray(b.genres),
    })),
  });
}
