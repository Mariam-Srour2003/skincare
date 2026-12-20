import Link from "next/link";
import { AlertTriangle, Camera, Flame, Plus, Trophy } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDailyLogWithItems } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, formatKey, hourInTz, keyRange, keyToDate, todayKey, weekStartKey } from "@/lib/dates";
import { getDaySummaries, getStreaks } from "@/lib/stats";
import { expiryInfo } from "@/lib/ingredients";
import { TodayChecklist, type ChecklistItem } from "@/components/dashboard/today-checklist";
import { WeekStrip } from "@/components/dashboard/week-strip";
import { QuickCheckin } from "@/components/dashboard/quick-checkin";
import { Card, CardHeader } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Today" };

function greeting(hour: number) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const hour = hourInTz(user.timezone);
  const weekStart = weekStartKey(today);
  const weekEnd = addDaysToKey(weekStart, 6);

  const [log, summaries, streaks, productCount, routineCount, attentionProducts, todayMedia, lastMedia] = await Promise.all([
    getDailyLogWithItems(user.id, keyToDate(today), { todayKey: today }),
    getDaySummaries(user.id, weekStart, weekEnd),
    getStreaks(user.id, today),
    prisma.product.count({ where: { userId: user.id } }),
    prisma.routine.count({ where: { userId: user.id, archivedAt: null } }),
    prisma.product.findMany({
      where: { userId: user.id, isActive: true, OR: [{ runningLow: true }, { paoMonths: { not: null }, openedAt: { not: null } }] },
      select: { id: true, name: true, brand: true, runningLow: true, openedAt: true, paoMonths: true },
    }),
    prisma.progressMedia.count({ where: { userId: user.id, date: keyToDate(today) } }),
    prisma.progressMedia.findFirst({ where: { userId: user.id }, orderBy: { date: "desc" }, select: { date: true } }),
  ]);
  const daysSincePhoto = lastMedia
    ? Math.round((keyToDate(today).getTime() - lastMedia.date.getTime()) / 86_400_000)
    : null;

  // The live log is fresher than the summary for today (it was just synced).
  const week = keyRange(weekStart, weekEnd).map((date) => {
    if (date === today) {
      return { date, done: log.items.filter((i) => i.completed).length, total: log.items.length };
    }
    const s = summaries.get(date);
    return { date, done: s?.done ?? 0, total: s?.total ?? 0 };
  });
  const weekTotal = week.filter((d) => d.date <= today).reduce((a, d) => a + d.total, 0);
  const weekDone = week.filter((d) => d.date <= today).reduce((a, d) => a + d.done, 0);
  const weekPercent = weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0;

  const attention = attentionProducts
    .map((p) => ({ ...p, expiry: expiryInfo(p.openedAt, p.paoMonths, today) }))
    .filter((p) => p.runningLow || (p.expiry && p.expiry.status !== "ok"));

  const done = log.items.filter((i) => i.completed).length;
  const total = log.items.length;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">{formatKey(today, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="mt-1 font-display text-[2.25rem] font-bold sm:text-5xl">
            {greeting(hour)}, {firstName}
          </h1>
        </div>
        {total > 0 ? (
          <p className="text-muted">
            <span className="font-display text-3xl font-bold text-ink">{done}</span>
            <span className="font-display text-xl font-bold text-ink">/{total}</span> steps today
          </p>
        ) : null}
      </header>

      {productCount === 0 || routineCount === 0 ? (
        <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">
              {productCount === 0 ? "Add the products you use" : "Build your first routine"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {productCount === 0
                ? "Start with your cleanser, moisturizer and sunscreen. Routines are made from your products."
                : "Pick the products for your morning or night and put them in order."}
            </p>
          </div>
          <Link
            href={productCount === 0 ? "/products/new" : "/routines/new"}
            className={buttonVariants({ variant: "primary" })}
          >
            <Plus aria-hidden />
            {productCount === 0 ? "Add a product" : "Create a routine"}
          </Link>
        </Card>
      ) : null}

      {todayMedia === 0 && productCount > 0 ? (
        <Link
          href={`/daily/${today}#photos`}
          className="flex items-center gap-4 rounded-2xl border border-dashed border-sage/60 bg-sage-soft/40 p-4 transition-colors hover:bg-sage-soft"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage text-white dark:text-[#0f1714]">
            <Camera className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block font-bold">Add today&apos;s skin photo</span>
            <span className="block text-sm text-muted">
              {daysSincePhoto === null
                ? "Your first photo is the baseline everything gets compared to."
                : daysSincePhoto === 1
                  ? "Your last one was yesterday. Same light and angle makes them easier to compare."
                  : `Your last one was ${daysSincePhoto} days ago.`}
            </span>
          </span>
        </Link>
      ) : null}

      <TodayChecklist
        dateKey={today}
        items={log.items as unknown as ChecklistItem[]}
        firstPeriod={hour >= 15 || hour < 4 ? "NIGHT" : "MORNING"}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5 sm:p-6">
          <CardHeader
            title="This week"
            description={weekTotal ? `${weekPercent}% of planned steps done so far` : "Nothing tracked yet this week"}
          />
          <div className="mt-4">
            <WeekStrip days={week} today={today} />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5">
            <div className="flex items-center gap-3">
              <Flame className="size-5 text-dawn" aria-hidden />
              <div>
                <dt className="text-[13px] text-muted">Current streak</dt>
                <dd className="font-display text-xl font-bold">
                  {streaks.current} {streaks.current === 1 ? "day" : "days"}
                </dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Trophy className="size-5 text-sage" aria-hidden />
              <div>
                <dt className="text-[13px] text-muted">Best streak</dt>
                <dd className="font-display text-xl font-bold">
                  {streaks.best} {streaks.best === 1 ? "day" : "days"}
                </dd>
              </div>
            </div>
          </dl>
          <p className="mt-3 text-[13px] text-muted">A streak counts days where every planned step was done.</p>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Check in" />
          <div className="mt-4">
            <QuickCheckin dateKey={today} skinRating={log.skinRating} stressLevel={log.stressLevel} />
          </div>
        </Card>
      </div>

      {attention.length > 0 ? (
        <Card className="p-5 sm:p-6">
          <CardHeader
            title="Products to check"
            action={
              <Link href="/products?view=attention" className="text-sm font-bold text-sage underline-offset-4 hover:underline">
                See all
              </Link>
            }
          />
          <ul className="mt-3 divide-y divide-line">
            {attention.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <Link href={`/products/${p.id}`} className="min-w-0">
                  <span className="block truncate font-bold">{p.name}</span>
                  <span className="block truncate text-[13px] text-muted">{p.brand}</span>
                </Link>
                <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-bold">
                  <AlertTriangle
                    className={p.expiry?.status === "expired" ? "size-4 text-danger" : "size-4 text-warn"}
                    aria-hidden
                  />
                  {p.expiry?.status === "expired"
                    ? "Expired"
                    : p.expiry?.status === "soon"
                      ? `Expires in ${p.expiry.daysLeft} ${p.expiry.daysLeft === 1 ? "day" : "days"}`
                      : "Running low"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
