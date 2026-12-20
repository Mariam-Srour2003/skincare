import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/api";
import { productSchema, toProductData } from "@/lib/validators/product";
import type { Prisma } from "@prisma/client";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const product = await prisma.product.findFirst({ where: { id: decodedId, userId: auth.user.id } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  return NextResponse.json(product);
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const exists = await prisma.product.findFirst({ where: { id: decodedId, userId: auth.user.id } });
  if (!exists) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const body = await req.json();
  const parsed = productSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  }

  const updated = await prisma.product.update({
    where: { id: decodedId },
    data: toProductData(parsed.data) as Prisma.ProductUpdateInput,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const exists = await prisma.product.findFirst({ where: { id: decodedId, userId: auth.user.id } });
  if (!exists) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const [routineUses, historyUses] = await Promise.all([
    prisma.routineItem.count({ where: { productId: decodedId, routine: { archivedAt: null } } }),
    prisma.dailyLogItem.count({ where: { productId: decodedId } }),
  ]);

  if (routineUses > 0) {
    return NextResponse.json(
      { error: "This product is a step in one of your routines. Remove it from the routine first, or mark it inactive." },
      { status: 409 },
    );
  }

  if (historyUses > 0) {
    return NextResponse.json(
      { error: "This product is part of your tracked history, so it can't be deleted. Mark it inactive to hide it from routines." },
      { status: 409 },
    );
  }

  // Old (archived) routine versions may still reference it; they're only kept for history.
  await prisma.$transaction([
    prisma.routineItem.deleteMany({ where: { productId: decodedId } }),
    prisma.product.delete({ where: { id: decodedId } }),
  ]);
  return NextResponse.json({ ok: true });
}
