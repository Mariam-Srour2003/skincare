import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { getDailyLogWithItems } from "@/lib/daily-log";
import { addDaysToKey, keyToDate, todayKey, weekStartKey } from "@/lib/dates";
import { getDaySummaries, getStreaks } from "@/lib/stats";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const today = todayKey(auth.user.timezone);
  const weekStart = weekStartKey(today);
  const [todayLog, week, streaks] = await Promise.all([
    getDailyLogWithItems(auth.user.id, keyToDate(today), { todayKey: today }),
    getDaySummaries(auth.user.id, weekStart, addDaysToKey(weekStart, 6)),
    getStreaks(auth.user.id, today),
  ]);

  const weekTotal = [...week.values()].reduce((a, d) => a + d.total, 0);
  const weekDone = [...week.values()].reduce((a, d) => a + d.done, 0);
  const todayDone = todayLog.items.filter((item) => item.completed).length;
  const todayTotal = todayLog.items.length;

  return NextResponse.json({
    today: {
      date: today,
      total: todayTotal,
      completed: todayDone,
      percent: todayTotal ? Math.round((todayDone / todayTotal) * 100) : 0,
      morning: todayLog.items.filter((item) => item.routinePeriod === "MORNING"),
      night: todayLog.items.filter((item) => item.routinePeriod === "NIGHT"),
    },
    weekly: { total: weekTotal, completed: weekDone, percent: weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0 },
    streak: streaks.current,
    bestStreak: streaks.best,
  });
}
