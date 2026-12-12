import { NextResponse } from "next/server";
import { getSqlite } from "@/lib/db/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sqlite = getSqlite();
  const total = sqlite.prepare("SELECT COUNT(*) AS c FROM books").get() as { c: number };
  const indie = sqlite
    .prepare("SELECT COUNT(*) AS c FROM books WHERE indie = 1")
    .get() as { c: number };
  const publishers = sqlite
    .prepare("SELECT COUNT(*) AS c FROM publishers WHERE indie = 1")
    .get() as { c: number };
  return NextResponse.json({
    books: total.c,
    indieBooks: indie.c,
    indiePublishers: publishers.c,
  });
}
