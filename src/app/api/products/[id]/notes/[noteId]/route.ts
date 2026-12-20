import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function DELETE(_: Request, context: { params: Promise<{ id: string; noteId: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id, noteId } = await context.params;

  const deleted = await prisma.productNote.deleteMany({ where: { id: noteId, productId: id, userId: auth.user.id } });
  if (!deleted.count) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
