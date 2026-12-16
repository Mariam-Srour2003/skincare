import { DayOfWeek, Prisma, RoutinePeriod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseDateKey, weekdayOfKey } from "@/lib/dates";

export function getDayOfWeek(dateKey: string): DayOfWeek {
  return weekdayOfKey(dateKey) as DayOfWeek;
}

/** Picks the routine for each period on a given weekday: a weekday-specific one wins over the default. */
async function plannedItemsFor(userId: string, dayOfWeek: DayOfWeek) {
  const routines = await prisma.routine.findMany({
    where: {
      userId,
      archivedAt: null,
      OR: [{ days: { some: { dayOfWeek } } }, { isDefault: true }],
    },
    include: {
      days: true,
      items: { include: { product: true }, orderBy: { displayOrder: "asc" } },
    },
    // newest first, so if two routines overlap the most recently saved one wins (consistently)
    orderBy: { createdAt: "desc" },
  });

  const selected = new Map<RoutinePeriod, (typeof routines)[number]>();
  for (const r of routines) {
    if (!selected.has(r.period) && r.days.some((d) => d.dayOfWeek === dayOfWeek)) selected.set(r.period, r);
  }
  for (const r of routines) {
    if (!selected.has(r.period) && r.isDefault) selected.set(r.period, r);
  }

  const items: Array<{
    productId: string;
    routinePeriod: RoutinePeriod;
    routineName: string;
    plannedOrder: number;
    plannedNote: string | null;
  }> = [];
  const seen = new Set<string>();

  for (const routine of selected.values()) {
    let order = 0;
    for (const item of routine.items) {
      if (!item.product.isActive || item.product.archivedAt) continue;
      const key = `${item.productId}:${routine.period}`;
      if (seen.has(key)) continue; // same product twice in one routine -> one checklist row
      seen.add(key);
      order++;
      items.push({
        productId: item.productId,
        routinePeriod: routine.period,
        routineName: routine.name,
        plannedOrder: order,
        plannedNote: item.instructions,
      });
    }
  }
  return items;
}

/**
 * Makes sure a DailyLog exists for `dateKey` and that its checklist matches the user's routines.
 *
 * - Today and future days are re-synced with the current routines (ticks/skips are kept).
 * - Past days that already have a log are frozen: editing a routine later never rewrites history.
 * - Past days without a log are created from the current routines so they can be backfilled.
 */
export async function ensureDailyLog(userId: string, dateKey: string, today: string) {
  const date = parseDateKey(dateKey);
  if (!date) throw new Error("Invalid date");
  const dayOfWeek = getDayOfWeek(dateKey);

  const existing = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId, date } },
    include: { items: true },
  });

  if (existing && dateKey < today) return existing;

  const planned = await plannedItemsFor(userId, dayOfWeek);

  const log =
    existing ??
    (await prisma.dailyLog.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, dayOfWeek },
      update: {},
      include: { items: true },
    }));

  const previous = new Map(log.items.map((i) => [`${i.productId}:${i.routinePeriod}`, i]));
  const next = planned.map((p) => {
    const saved = previous.get(`${p.productId}:${p.routinePeriod}`);
    return {
      dailyLogId: log.id,
      ...p,
      completed: saved?.completed ?? false,
      completedAt: saved?.completedAt ?? null,
      skipped: saved?.skipped ?? false,
    };
  });

  const unchanged =
    log.items.length === next.length &&
    next.every((n) => {
      const old = previous.get(`${n.productId}:${n.routinePeriod}`);
      return (
        old &&
        old.routineName === n.routineName &&
        old.plannedOrder === n.plannedOrder &&
        (old.plannedNote ?? null) === (n.plannedNote ?? null)
      );
    });

  if (!unchanged) {
    await prisma.$transaction([
      prisma.dailyLogItem.deleteMany({ where: { dailyLogId: log.id } }),
      ...(next.length ? [prisma.dailyLogItem.createMany({ data: next, skipDuplicates: true })] : []),
    ]);
  }

  return log;
}

export const dailyLogInclude = {
  items: {
    include: { product: true },
    orderBy: [{ routinePeriod: "asc" }, { plannedOrder: "asc" }],
  },
} satisfies Prisma.DailyLogInclude;

export async function getDailyLogWithItems(userId: string, dateKey: string, today: string) {
  const log = await ensureDailyLog(userId, dateKey, today);
  return prisma.dailyLog.findUniqueOrThrow({ where: { id: log.id }, include: dailyLogInclude });
}

export type DailyLogWithItems = Awaited<ReturnType<typeof getDailyLogWithItems>>;
