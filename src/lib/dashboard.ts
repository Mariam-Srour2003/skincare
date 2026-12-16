import { prisma } from "@/lib/prisma";
import { getDailyLogWithItems } from "@/lib/daily-log";
import { addDays, parseDateKey, startOfWeekKey, toDateKey } from "@/lib/dates";
import { checkRoutine, effectiveExpiry, expiryStatus, parseActives, type RoutineWarning } from "@/lib/skincare";
import { currentStreak, longestStreak, rangePercent, type DayStat } from "@/lib/stats";

/** Per-day completion stats between two date keys (inclusive). */
export async function getDayStats(userId: string, fromKey: string, toKey: string): Promise<DayStat[]> {
  const logs = await prisma.dailyLog.findMany({
    where: { userId, date: { gte: parseDateKey(fromKey)!, lte: parseDateKey(toKey)! } },
    select: { date: true, items: { select: { completed: true, skipped: true } } },
    orderBy: { date: "asc" },
  });
  return logs.map((log) => ({
    date: toDateKey(log.date),
    total: log.items.length,
    done: log.items.filter((i) => i.completed).length,
    skipped: log.items.filter((i) => i.skipped).length,
  }));
}

export type ProductAlert = { id: string; name: string; state: "expired" | "soon"; daysLeft: number; date: string };

export async function getProductAlerts(userId: string, today: string): Promise<ProductAlert[]> {
  const products = await prisma.product.findMany({
    where: {
      userId,
      isActive: true,
      archivedAt: null,
      OR: [{ expiresAt: { not: null } }, { AND: [{ openedAt: { not: null } }, { paoMonths: { not: null } }] }],
    },
    select: { id: true, name: true, openedAt: true, paoMonths: true, expiresAt: true },
  });

  return products
    .map((p) => ({ p, status: expiryStatus(effectiveExpiry(p), today) }))
    .filter(({ status }) => status && status.state !== "ok")
    .map(({ p, status }) => ({
      id: p.id,
      name: p.name,
      state: status!.state as "expired" | "soon",
      daysLeft: status!.daysLeft,
      date: status!.date,
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export type RoutineAlert = { routineId: string; routineName: string; warnings: RoutineWarning[] };

export async function getRoutineAlerts(userId: string, today: string): Promise<RoutineAlert[]> {
  const routines = await prisma.routine.findMany({
    where: { userId, archivedAt: null },
    include: { items: { include: { product: true }, orderBy: { displayOrder: "asc" } } },
  });
  return routines
    .map((r) => ({
      routineId: r.id,
      routineName: r.name,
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
    }))
    .filter((r) => r.warnings.length > 0);
}

export async function getDashboard(userId: string, today: string) {
  const [log, stats, productCount, routineCount, productAlerts, routineAlerts, photoCount] = await Promise.all([
    getDailyLogWithItems(userId, today, today),
    getDayStats(userId, addDays(today, -365), today),
    prisma.product.count({ where: { userId, archivedAt: null } }),
    prisma.routine.count({ where: { userId, archivedAt: null } }),
    getProductAlerts(userId, today),
    getRoutineAlerts(userId, today),
    prisma.progressPhoto.count({ where: { userId } }),
  ]);

  // Stats for "today" come from the freshly-synced log, not the earlier query.
  const todayStat: DayStat = {
    date: today,
    total: log.items.length,
    done: log.items.filter((i) => i.completed).length,
    skipped: log.items.filter((i) => i.skipped).length,
  };
  const allStats = [...stats.filter((s) => s.date !== today), todayStat];

  const weekStart = startOfWeekKey(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDate = new Map(allStats.map((s) => [s.date, s]));
  const last30 = allStats.filter((s) => s.date > addDays(today, -30));

  return {
    today,
    log,
    todayStat,
    week: week.map((date) => ({ date, stat: byDate.get(date) ?? null })),
    weekPercent: rangePercent(week.map((d) => byDate.get(d)).filter((s): s is DayStat => !!s && s.date <= today)),
    monthPercent: rangePercent(last30),
    streak: currentStreak(allStats, today),
    bestStreak: longestStreak(allStats),
    onboarding: { hasProducts: productCount > 0, hasRoutines: routineCount > 0, hasPhotos: photoCount > 0 },
    productAlerts,
    routineAlerts,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;
