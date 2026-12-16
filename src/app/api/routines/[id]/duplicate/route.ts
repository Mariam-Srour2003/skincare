import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFound, requireUser } from "@/lib/api";
import { routineInclude } from "@/lib/routines";

/** Copies a routine as an unscheduled draft (no days, not everyday) so it can't clash with the original. */
export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const source = await prisma.routine.findFirst({ where: { id, userId: auth.user.id, archivedAt: null }, include: routineInclude });
  if (!source) return notFound("Routine not found");

  const copy = await prisma.routine.create({
    data: {
      userId: auth.user.id,
      createdById: auth.user.id,
      name: `${source.name} (copy)`.slice(0, 100),
      period: source.period,
      isDefault: false,
      items: {
        create: source.items
          .filter((i) => !i.product.archivedAt)
          .map((item, index) => ({ productId: item.productId, displayOrder: index + 1, instructions: item.instructions })),
      },
    },
  });

  return NextResponse.json({ id: copy.id }, { status: 201 });
}
