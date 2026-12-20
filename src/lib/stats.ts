import { prisma } from "@/lib/prisma";
import { addDaysToKey, keyFromDate, keyToDate } from "@/lib/dates";

export type DaySummary = {
  date: string;
  done: number;
  total: number;
  morningDone: number;
  morningTotal: number;
  nightDone: number;
  nightTotal: number;
  skinRating: number | null;
  stressLevel: number | null;
  sleepHours: number | null;
  waterGlasses: number | null;
  concerns: string[];
  mediaCount: number;
  note: string | null;
};

export function parseConcerns(value: string | null | undefined) {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function getDaySummaries(userId: string, startKey: string, endKey: string) {
  const logs = await prisma.dailyLog.findMany({
    where: { userId, date: { gte: keyToDate(startKey), lte: keyToDate(endKey) } },
    include: { items: { select: { completed: true, routinePeriod: true } } },
    orderBy: { date: "asc" },
  });

  const media = await prisma.progressMedia.groupBy({
    by: ["date"],
    where: { userId, date: { gte: keyToDate(startKey), lte: keyToDate(endKey) } },
    _count: { _all: true },
  });
  const mediaCounts = new Map(media.map((m) => [keyFromDate(m.date), m._count._all]));

  const map = new Map<string, DaySummary>();
  for (const log of logs) {
    const morning = log.items.filter((i) => i.routinePeriod === "MORNING");
    const night = log.items.filter((i) => i.routinePeriod === "NIGHT");
    map.set(keyFromDate(log.date), {
      date: keyFromDate(log.date),
      done: log.items.filter((i) => i.completed).length,
      total: log.items.length,
      morningDone: morning.filter((i) => i.completed).length,
      morningTotal: morning.length,
      nightDone: night.filter((i) => i.completed).length,
      nightTotal: night.length,
      skinRating: log.skinRating,
      stressLevel: log.stressLevel,
      sleepHours: log.sleepHours,
      waterGlasses: log.waterGlasses,
      concerns: parseConcerns(log.concerns),
      mediaCount: mediaCounts.get(keyFromDate(log.date)) ?? 0,
      note: log.note,
    });
  }
  // Days with media but no log still count for the calendar.
  for (const [key, count] of mediaCounts) {
    if (!map.has(key)) {
      map.set(key, {
        date: key, done: 0, total: 0, morningDone: 0, morningTotal: 0, nightDone: 0, nightTotal: 0,
        skinRating: null, stressLevel: null, sleepHours: null, waterGlasses: null, concerns: [], mediaCount: count, note: null,
      });
    }
  }
  return map;
}

function isPerfect(day: DaySummary | undefined) {
  return Boolean(day && day.total > 0 && day.done === day.total);
}

/**
 * Current streak: consecutive perfect days ending today (or yesterday, if today
 * is still in progress). Days with no planned steps don't break a streak.
 * Best streak: longest run of perfect days in the user's whole history.
 */
export async function getStreaks(userId: string, today: string) {
  const logs = await prisma.dailyLog.findMany({
    where: { userId, date: { lte: keyToDate(today) } },
    include: { items: { select: { completed: true } } },
    orderBy: { date: "asc" },
  });

  const byKey = new Map(
    logs.map((log) => [
      keyFromDate(log.date),
      { total: log.items.length, done: log.items.filter((i) => i.completed).length },
    ]),
  );

  const perfect = (key: string) => {
    const d = byKey.get(key);
    return d ? d.total > 0 && d.done === d.total : false;
  };
  const neutral = (key: string) => {
    const d = byKey.get(key);
    return Boolean(d && d.total === 0);
  };

  let current = 0;
  let cursor = perfect(today) ? today : addDaysToKey(today, -1);
  // Safety bound: ~5 years
  for (let i = 0; i < 2000; i++) {
    if (perfect(cursor)) current += 1;
    else if (!neutral(cursor)) break;
    cursor = addDaysToKey(cursor, -1);
  }

  // Only neutral days may sit between two perfect days of the same run.
  const onlyNeutralBetween = (fromKey: string, toKey: string) => {
    let k = addDaysToKey(fromKey, 1);
    while (k < toKey) {
      if (!neutral(k)) return false;
      k = addDaysToKey(k, 1);
    }
    return true;
  };

  let best = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const log of logs) {
    const key = keyFromDate(log.date);
    const d = byKey.get(key)!;
    if (d.total === 0) continue;
    if (d.done === d.total) {
      run = prevKey !== null && run > 0 && onlyNeutralBetween(prevKey, key) ? run + 1 : 1;
    } else {
      run = 0;
    }
    best = Math.max(best, run);
    prevKey = key;
  }

  return { current, best: Math.max(best, current) };
}

export { isPerfect };
