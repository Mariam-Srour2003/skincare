import type { DayOfWeek, RoutinePeriod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/constants";
import { effectiveExpiry, parseActives } from "@/lib/skincare";

export const routineInclude = {
  days: true,
  items: { include: { product: true }, orderBy: { displayOrder: "asc" as const } },
};

type RoutineInput = {
  period: RoutinePeriod;
  isDefault?: boolean;
  daysOfWeek: DayOfWeek[];
  items: Array<{ productId: string }>;
};

/**
 * Business rules a routine must satisfy before saving. Returns a user-facing error, or null.
 * - every product must belong to the user and not be archived
 * - only one everyday (default) routine per period
 * - two weekday routines of the same period can't claim the same day
 */
export async function validateRoutine(userId: string, input: RoutineInput, excludeRoutineId?: string): Promise<string | null> {
  const productIds = [...new Set(input.items.map((i) => i.productId))];
  const owned = await prisma.product.findMany({
    where: { id: { in: productIds }, userId },
    select: { id: true, name: true, archivedAt: true },
  });
  if (owned.length !== productIds.length) return "One of the selected products no longer exists. Refresh and try again.";
  const archived = owned.filter((p) => p.archivedAt);
  if (archived.length) return `${archived.map((p) => p.name).join(", ")} was deleted. Pick another product for that step.`;

  const others = await prisma.routine.findMany({
    where: {
      userId,
      archivedAt: null,
      period: input.period,
      ...(excludeRoutineId ? { id: { not: excludeRoutineId } } : {}),
    },
    include: { days: true },
  });

  const periodLabel = input.period === "MORNING" ? "morning" : "night";

  if (input.isDefault) {
    const existingDefault = others.find((r) => r.isDefault);
    if (existingDefault) {
      return `“${existingDefault.name}” is already your everyday ${periodLabel} routine. Edit that one, or switch this one to specific days.`;
    }
  } else {
    for (const day of input.daysOfWeek) {
      const clash = others.find((r) => !r.isDefault && r.days.some((d) => d.dayOfWeek === day));
      if (clash) {
        return `${DAY_LABELS[day]} ${periodLabel} is already covered by “${clash.name}”. Remove ${DAY_LABELS[day]} from one of them.`;
      }
    }
  }
  return null;
}

/** Data the routine form needs: the user's products (with actives/expiry) and which days are taken. */
export async function getRoutineFormData(userId: string, excludeRoutineId?: string) {
  const [products, routines] = await Promise.all([
    prisma.product.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    prisma.routine.findMany({
      where: { userId, archivedAt: null, isDefault: false, ...(excludeRoutineId ? { id: { not: excludeRoutineId } } : {}) },
      include: { days: true },
    }),
  ]);

  const takenDays: Record<RoutinePeriod, Partial<Record<DayOfWeek, string>>> = { MORNING: {}, NIGHT: {} };
  for (const r of routines) for (const d of r.days) takenDays[r.period][d.dayOfWeek] = r.name;

  return {
    takenDays,
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      timeOfUse: p.timeOfUse,
      isActive: p.isActive,
      archived: !!p.archivedAt,
      actives: parseActives(p.actives),
      expiresOn: effectiveExpiry(p),
    })),
  };
}
