import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { parseDateKey, parseMonthKey, todayKey, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { MonthView } from "@/components/calendar/month-view";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { rangePercent } from "@/lib/stats";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const [ty, tm] = today.split("-").map(Number);
  const requested = parseMonthKey((await searchParams).month);
  const { year, month } = requested ?? { year: ty, month: tm };

  const first = `${year}-${pad(month)}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const last = `${year}-${pad(month)}-${pad(lastDay)}`;

  const logs = await prisma.dailyLog.findMany({
    where: { userId: user.id, date: { gte: parseDateKey(first)!, lte: parseDateKey(last)! } },
    select: { date: true, skinRating: true, note: true, items: { select: { completed: true, skipped: true } } },
  });
  const photoDays = await prisma.progressPhoto.findMany({
    where: { userId: user.id, date: { gte: parseDateKey(first)!, lte: parseDateKey(last)! } },
    select: { date: true },
    distinct: ["date"],
  });
  const withPhoto = new Set(photoDays.map((p) => toDateKey(p.date)));

  const days = logs.map((log) => ({
    date: toDateKey(log.date),
    total: log.items.length,
    done: log.items.filter((i) => i.completed).length,
    skipped: log.items.filter((i) => i.skipped).length,
    skinRating: log.skinRating,
    hasNote: !!log.note,
    hasPhoto: withPhoto.has(toDateKey(log.date)),
  }));

  const prevMonth = month === 1 ? `${year - 1}-12` : `${year}-${pad(month - 1)}`;
  const nextMonth = month === 12 ? `${year + 1}-01` : `${year}-${pad(month + 1)}`;
  const isCurrent = year === ty && month === tm;
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(parseDateKey(first)!);
  const pct = rangePercent(days.filter((d) => d.date <= today));

  return (
    <section className="space-y-4">
      <PageHeader
        title="Calendar"
        subtitle={pct === null ? "Tap a day to see or fill in its checklist and journal." : `${pct}% of steps done in ${monthName.split(" ")[0]}.`}
        actions={
          <a href="/api/export/history">
            <Button variant="secondary" size="sm">Export CSV</Button>
          </a>
        }
      />
      <div className="flex items-center justify-between">
        <Link href={`/calendar?month=${prevMonth}`} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Previous month">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center gap-3">
          <h2 className="section-title text-xl text-slate-900">{monthName}</h2>
          {!isCurrent ? (
            <Link href="/calendar" className="text-xs font-semibold text-sky-600">
              Today
            </Link>
          ) : null}
        </div>
        <Link href={`/calendar?month=${nextMonth}`} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Next month">
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>
      <MonthView year={year} month={month} today={today} days={days} />
    </section>
  );
}
