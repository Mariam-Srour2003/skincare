import Link from "next/link";
import { ListOrdered, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getDayOfWeek } from "@/lib/daily-log";
import { keyToDate, todayKey } from "@/lib/dates";
import { checkRoutine } from "@/lib/ingredients";
import { DAYS_OF_WEEK, DAY_LABELS } from "@/lib/constants";
import { RoutineList, type RoutineCard } from "@/components/routines/routine-list";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Routines" };

function scheduleLabel(isDefault: boolean, days: string[]) {
  if (isDefault) return "Any day without its own routine";
  if (days.length === 0) return "No days picked";
  if (days.length === 7) return "Every day";
  const ordered = DAYS_OF_WEEK.filter((d) => days.includes(d));
  return ordered.map((d) => DAY_LABELS[d].slice(0, 3)).join(", ");
}

export default async function RoutinesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const todayDow = getDayOfWeek(keyToDate(todayKey(user.timezone)));
  const routines = await prisma.routine.findMany({
    where: { userId: user.id, archivedAt: null },
    include: { days: true, items: { include: { product: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: [{ period: "asc" }, { isDefault: "desc" }, { createdAt: "desc" }],
  });

  // Which routine actually runs today for each period (same rule as the daily log).
  const todays = new Map<string, string>();
  for (const r of routines) if (r.days.some((d) => d.dayOfWeek === todayDow) && !todays.has(r.period)) todays.set(r.period, r.id);
  for (const r of routines) if (r.isDefault && !todays.has(r.period)) todays.set(r.period, r.id);

  const cards: RoutineCard[] = routines.map((r) => {
    const days = r.days.map((d) => d.dayOfWeek);
    const active = r.items.filter((i) => i.product.isActive);
    return {
      id: r.id,
      name: r.name,
      period: r.period,
      isDefault: r.isDefault,
      scheduleLabel: scheduleLabel(r.isDefault, days),
      isToday: todays.get(r.period) === r.id,
      unscheduled: !r.isDefault && days.length === 0,
      warnings: checkRoutine(r.period, active.map((i) => ({ product: i.product })), r.isDefault ? 7 : Math.max(days.length, 1)),
      items: r.items.map((i) => ({
        id: i.id,
        instructions: i.instructions,
        product: { id: i.product.id, name: i.product.name, brand: i.product.brand, isActive: i.product.isActive },
      })),
    };
  });

  const morning = cards.filter((c) => c.period === "MORNING");
  const night = cards.filter((c) => c.period === "NIGHT");

  return (
    <div className="space-y-10">
      <PageHeader
        title="Routines"
        description="An everyday routine for mornings and nights, plus optional ones for specific days."
        actions={
          <Link href="/routines/new" className={buttonVariants()}>
            <Plus aria-hidden /> New routine
          </Link>
        }
      />

      {cards.length === 0 ? (
        <EmptyState
          icon={<ListOrdered />}
          title="No routines yet"
          action={
            <Link href="/routines/new" className={buttonVariants()}>
              <Plus aria-hidden /> Create a routine
            </Link>
          }
        >
          Start with an everyday morning routine: cleanser, moisturizer, sunscreen.
        </EmptyState>
      ) : (
        [
          { title: "Morning", list: morning },
          { title: "Night", list: night },
        ].map((group) =>
          group.list.length ? (
            <section key={group.title} className="space-y-4">
              <h2 className="font-display text-2xl font-bold">{group.title}</h2>
              <RoutineList routines={group.list} />
            </section>
          ) : null,
        )
      )}
    </div>
  );
}
