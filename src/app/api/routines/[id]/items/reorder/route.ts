import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFound, parseBody, requireUser } from "@/lib/api";
import { reorderRoutineItemsSchema } from "@/lib/validators/routine";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const routine = await prisma.routine.findFirst({
    where: { id, userId: auth.user.id, archivedAt: null },
    include: { items: { select: { id: true } } },
  });
  if (!routine) return notFound("Routine not found");

  const { data, response } = await parseBody(req, reorderRoutineItemsSchema);
  if (response) return response;

  const current = new Set(routine.items.map((i) => i.id));
  const sameSet = data.itemIds.length === current.size && new Set(data.itemIds).size === current.size && data.itemIds.every((i) => current.has(i));
  if (!sameSet) return NextResponse.json({ error: "The list of steps changed. Refresh and try again." }, { status: 409 });

  // Two phases: move everything out of the way first, otherwise the
  // @@unique([routineId, displayOrder]) constraint fails mid-way.
  const offset = 10_000;
  await prisma.$transaction([
    ...data.itemIds.map((itemId, index) =>
      prisma.routineItem.update({ where: { id: itemId }, data: { displayOrder: offset + index + 1 } }),
    ),
    ...data.itemIds.map((itemId, index) =>
      prisma.routineItem.update({ where: { id: itemId }, data: { displayOrder: index + 1 } }),
    ),
  ]);

  return NextResponse.json({ ok: true });
}
