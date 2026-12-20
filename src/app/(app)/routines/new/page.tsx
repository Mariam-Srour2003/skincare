import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/page-header";
import { routineProductSelect } from "@/app/(app)/routines/product-select";

export const metadata = { title: "New routine" };

export default async function NewRoutinePage() {
  const user = await getSessionUser();
  if (!user) return null;

  const products = await prisma.product.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
    select: routineProductSelect,
  });

  return (
    <div className="space-y-8">
      <PageHeader title="New routine" />
      <RoutineForm products={products} />
    </div>
  );
}
