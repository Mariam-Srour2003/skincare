import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/api";

/**
 * Copy a routine and its steps. The copy has no days and isn't a default, so
 * it doesn't change what's scheduled until the user picks its days.
 */
export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const source = await prisma.routine.findFirst({
    where: { id, userId: auth.user.id, archivedAt: null },
    include: { items: { orderBy: { displayOrder: "asc" } } },
  });
  if (!source) return NextResponse.json({ error: "Routine not found" }, { status: 404 });

  const copy = await prisma.routine.create({
    data: {
      userId: auth.user.id,
      createdById: auth.user.id,
      name: `${source.name} (copy)`.slice(0, 100),
      period: source.period,
      isDefault: false,
      items: {
        create: source.items.map((item, index) => ({
          productId: item.productId,
          displayOrder: index + 1,
          instructions: item.instructions,
        })),
      },
    },
  });

  return NextResponse.json({ id: copy.id }, { status: 201 });
}
