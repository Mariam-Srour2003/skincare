import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFound, parseBody, requireUser } from "@/lib/api";
import { productPatchSchema } from "@/lib/validators/product";
import { productDataFromInput } from "@/lib/products";

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(userId: string, context: Ctx) {
  const id = decodeURIComponent((await context.params).id);
  return prisma.product.findFirst({ where: { id, userId } });
}

export async function GET(_: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const product = await findOwned(auth.user.id, context);
  if (!product) return notFound("Product not found");
  return NextResponse.json(product);
}

export async function PATCH(req: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const product = await findOwned(auth.user.id, context);
  if (!product) return notFound("Product not found");

  const { data, response } = await parseBody(req, productPatchSchema);
  if (response) return response;

  // Guard the dates-in-order rule against the stored values too (partial updates).
  const opened = data.openedAt !== undefined ? data.openedAt : product.openedAt?.toISOString().slice(0, 10) ?? null;
  const expires = data.expiresAt !== undefined ? data.expiresAt : product.expiresAt?.toISOString().slice(0, 10) ?? null;
  if (opened && expires && opened > expires) {
    return NextResponse.json({ error: "Expiry date can't be before the opened date" }, { status: 400 });
  }

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      ...productDataFromInput(data),
      // Un-archiving: re-activating an archived product brings it back to the list.
      ...(data.isActive === true && product.archivedAt ? { archivedAt: null } : {}),
    },
  });
  return NextResponse.json(updated);
}

/**
 * Deleting a product:
 * - used in a current routine  -> 409, the user must remove it from those routines first
 * - has history (past logs / old routine versions) -> archived (hidden, history stays intact)
 * - never used -> deleted for real
 */
export async function DELETE(_: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const product = await findOwned(auth.user.id, context);
  if (!product) return notFound("Product not found");

  const activeRoutines = await prisma.routine.findMany({
    where: { userId: auth.user.id, archivedAt: null, items: { some: { productId: product.id } } },
    select: { name: true },
  });
  if (activeRoutines.length) {
    const names = activeRoutines.map((r) => `“${r.name}”`).join(", ");
    return NextResponse.json(
      { error: `This product is used in ${names}. Remove it from ${activeRoutines.length > 1 ? "those routines" : "that routine"} first, or mark it inactive instead.` },
      { status: 409 },
    );
  }

  const [historyCount, oldRoutineCount] = await Promise.all([
    prisma.dailyLogItem.count({ where: { productId: product.id } }),
    prisma.routineItem.count({ where: { productId: product.id } }),
  ]);

  if (historyCount + oldRoutineCount > 0) {
    await prisma.product.update({ where: { id: product.id }, data: { archivedAt: new Date(), isActive: false } });
    return NextResponse.json({ ok: true, archived: true });
  }

  await prisma.product.delete({ where: { id: product.id } });
  return NextResponse.json({ ok: true, archived: false });
}
