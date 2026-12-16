import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayKey } from "@/lib/dates";
import { getRoutineFormData } from "@/lib/routines";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function EditRoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const routine = await prisma.routine.findFirst({
    where: { id, userId: user.id, archivedAt: null },
    include: { days: true, items: { orderBy: { displayOrder: "asc" } } },
  });
  if (!routine) notFound();

  const { products, takenDays } = await getRoutineFormData(user.id, routine.id);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Edit routine" subtitle="Changes apply from today. Past days keep what you actually did." />
      <RoutineForm
        routineId={routine.id}
        products={products}
        today={todayKey(user.timezone)}
        takenDays={takenDays}
        initial={{
          name: routine.name,
          period: routine.period,
          isDefault: routine.isDefault,
          daysOfWeek: routine.days.map((d) => d.dayOfWeek),
          items: routine.items.map((i) => ({ productId: i.productId, instructions: i.instructions })),
        }}
      />
    </section>
  );
}
