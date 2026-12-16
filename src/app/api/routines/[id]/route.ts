import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFound, parseBody, requireUser } from "@/lib/api";
import { routineSchema } from "@/lib/validators/routine";
import { routineInclude, validateRoutine } from "@/lib/routines";

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(userId: string, context: Ctx) {
  const { id } = await context.params;
  return prisma.routine.findFirst({ where: { id, userId, archivedAt: null }, include: routineInclude });
}

export async function GET(_: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const routine = await findOwned(auth.user.id, context);
  if (!routine) return notFound("Routine not found");
  return NextResponse.json(routine);
}

/**
 * Routines are versioned: an edit archives the old version and creates a new one, so past
 * daily logs keep pointing at what was actually planned that day. Today's checklist re-syncs
 * automatically (ticks are kept for steps that are still there).
 */
export async function PATCH(req: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const existing = await findOwned(auth.user.id, context);
  if (!existing) return notFound("Routine not found — it may have been edited in another tab. Refresh and try again.");

  const { data, response } = await parseBody(req, routineSchema);
  if (response) return response;

  const error = await validateRoutine(auth.user.id, data, existing.id);
  if (error) return NextResponse.json({ error }, { status: 409 });

  const updated = await prisma.$transaction(async (tx) => {
    // Re-check inside the transaction so two quick saves can't both create a new version.
    const archived = await tx.routine.updateMany({
      where: { id: existing.id, archivedAt: null },
      data: { archivedAt: new Date() },
    });
    if (archived.count === 0) return null;

    return tx.routine.create({
      data: {
        userId: existing.userId,
        createdById: auth.user.id,
        name: data.name,
        period: data.period,
        isDefault: data.isDefault ?? false,
        days: { create: data.isDefault ? [] : data.daysOfWeek.map((dayOfWeek) => ({ dayOfWeek })) },
        items: {
          create: data.items.map((item, index) => ({
            productId: item.productId,
            displayOrder: index + 1,
            instructions: item.instructions?.trim() || null,
          })),
        },
      },
      include: routineInclude,
    });
  });

  if (!updated) return NextResponse.json({ error: "This routine was just changed somewhere else. Refresh and try again." }, { status: 409 });
  return NextResponse.json({ ...updated, updatedFromRoutineId: existing.id });
}

/** Archives the routine (it disappears from the list and future checklists; history is kept). */
export async function DELETE(_: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const existing = await findOwned(auth.user.id, context);
  if (!existing) return notFound("Routine not found");

  await prisma.routine.update({ where: { id: existing.id }, data: { archivedAt: new Date() } });
  return NextResponse.json({ ok: true });
}
