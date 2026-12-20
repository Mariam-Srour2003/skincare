import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/page-header";
import { routineProductSelect } from "@/app/(app)/routines/product-select";
import { getDefaultNames } from "@/lib/routines";

export const metadata = { title: "Edit routine" };

export default async function EditRoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const [products, routine, defaults] = await Promise.all([
    prisma.product.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: routineProductSelect }),
    prisma.routine.findFirst({
      where: { id, userId: user.id, archivedAt: null },
      include: { days: true, items: { orderBy: { displayOrder: "asc" } } },
    }),
    getDefaultNames(user.id, id),
  ]);
  if (!routine) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title="Edit routine" description={routine.name} />
      <RoutineForm
        products={products}
        routineId={routine.id}
        defaults={defaults}
        initial={{
          name: routine.name,
          period: routine.period,
          isDefault: routine.isDefault,
          daysOfWeek: routine.days.map((d) => d.dayOfWeek),
          items: routine.items.map((i) => ({ productId: i.productId, instructions: i.instructions })),
        }}
      />
    </div>
  );
}
