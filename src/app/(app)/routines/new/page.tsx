import { getSessionUser } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { getRoutineFormData } from "@/lib/routines";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewRoutinePage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { products, takenDays } = await getRoutineFormData(user.id);
  const period = (await searchParams).period === "NIGHT" ? "NIGHT" : "MORNING";

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="New routine" subtitle="Pick the products and the order you use them." />
      <RoutineForm
        products={products}
        today={todayKey(user.timezone)}
        takenDays={takenDays}
        initial={{ name: "", period, isDefault: false, daysOfWeek: [], items: [{ productId: "", instructions: null }] }}
      />
    </section>
  );
}
