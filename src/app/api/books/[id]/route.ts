import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { books, vibeScores } from "@/lib/db/schema";
import { vibesFromRow } from "@/lib/scoring/rubric";
import { buyLinks } from "@/lib/books/buy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const db = getDb();
  const book = db.select().from(books).where(eq(books.id, id)).get();
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const vibes = db
    .select()
    .from(vibeScores)
    .where(eq(vibeScores.bookId, id))
    .get();
  let traits: string[] = [];
  try {
    traits = JSON.parse(book.traits || "[]");
  } catch {
    traits = [];
  }

  return NextResponse.json({
    book: {
      ...book,
      traits,
      vibes: vibesFromRow(vibes as unknown as Record<string, unknown>),
      buy: buyLinks(book),
    },
  });
}
