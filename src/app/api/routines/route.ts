import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseBody, requireUser } from "@/lib/api";
import { routineSchema } from "@/lib/validators/routine";
import { routineInclude, validateRoutine } from "@/lib/routines";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const routines = await prisma.routine.findMany({
    where: { userId: auth.user.id, archivedAt: null },
    include: routineInclude,
    orderBy: [{ period: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(routines);
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { data, response } = await parseBody(req, routineSchema);
  if (response) return response;

  const error = await validateRoutine(auth.user.id, data);
  if (error) return NextResponse.json({ error }, { status: 409 });

  const routine = await prisma.routine.create({
    data: {
      userId: auth.user.id,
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

  return NextResponse.json(routine, { status: 201 });
}
