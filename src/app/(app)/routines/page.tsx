import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { checkRoutine, effectiveExpiry, parseActives } from "@/lib/skincare";
import { RoutineList } from "@/components/routines/routine-list";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";

export default async function RoutinesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const routines = await prisma.routine.findMany({
    where: { userId: user.id, archivedAt: null },
    include: { days: true, items: { include: { product: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Routines"
        subtitle="Your morning and night steps, and which days they run."
        actions={
          <Link href="/routines/new">
            <Button>
              <Plus className="mr-1.5 h-4 w-4" /> New routine
            </Button>
          </Link>
        }
      />
      <RoutineList
        routines={routines.map((r) => ({
          id: r.id,
          name: r.name,
          period: r.period,
          isDefault: r.isDefault,
          days: r.days.map((d) => d.dayOfWeek),
          items: r.items.map((i) => ({
            id: i.id,
            instructions: i.instructions,
            product: { name: i.product.name, brand: i.product.brand, unavailable: !i.product.isActive || !!i.product.archivedAt },
          })),
          warnings: checkRoutine(
            r.period,
            r.items.map((i) => ({
              id: i.product.id,
              name: i.product.name,
              category: i.product.category,
              actives: parseActives(i.product.actives),
              isActive: i.product.isActive && !i.product.archivedAt,
              expiresOn: effectiveExpiry(i.product),
            })),
            today,
          ).filter((w) => w.level === "warning"),
        }))}
      />
    </section>
  );
}
