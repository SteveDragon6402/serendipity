import { NextRequest, NextResponse } from "next/server";
import { expandTreeNode } from "@/lib/books/tree";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      bookId?: string;
      excludeIds?: string[];
    };
    if (!body.bookId) {
      return NextResponse.json({ error: "bookId is required" }, { status: 400 });
    }
    const expansion = expandTreeNode(body.bookId, body.excludeIds || []);
    if (expansion.branches.length !== 3) {
      return NextResponse.json(
        { error: "Invariant failed: expected exactly 3 branches" },
        { status: 500 }
      );
    }
    const ids = expansion.branches.map((b) => b.book.id);
    if (new Set(ids).size !== 3) {
      return NextResponse.json(
        { error: "Invariant failed: duplicate branch books" },
        { status: 500 }
      );
    }
    return NextResponse.json(expansion);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Expand failed" },
      { status: 500 }
    );
  }
}
