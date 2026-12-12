import { NextRequest, NextResponse } from "next/server";
import { getBookDeep } from "@/lib/books/lookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const deep = await getBookDeep(id);
  if (!deep) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(deep);
}
