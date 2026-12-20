import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { productNoteSchema } from "@/lib/validators/daily";
import { isDateKey, keyToDate } from "@/lib/dates";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;
  const notes = await prisma.productNote.findMany({
    where: { productId: id, userId: auth.user.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(notes);
}

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;

  const product = await prisma.product.findFirst({ where: { id, userId: auth.user.id }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const parsed = productNoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isDateKey(parsed.data.date)) {
    return NextResponse.json({ error: parsed.success ? "Pick a valid date" : parsed.error.issues[0]?.message }, { status: 400 });
  }

  const note = await prisma.productNote.create({
    data: { userId: auth.user.id, productId: id, date: keyToDate(parsed.data.date), body: parsed.data.body },
  });
  return NextResponse.json(note, { status: 201 });
}
