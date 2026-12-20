import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { daysInMonth, formatKey, shiftMonth, todayKey } from "@/lib/dates";
import { getDaySummaries } from "@/lib/stats";
import { MonthView } from "@/components/calendar/month-view";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";
import { CONCERN_LABELS } from "@/lib/constants";

export const metadata = { title: "History" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const requested = (await searchParams).month;
  const month = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : today.slice(0, 7);
  const start = `${month}-01`;
  const end = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
  const summaries = await getDaySummaries(user.id, start, end);

  const tracked = [...summaries.values()].filter((s) => s.total > 0 && s.date <= today);
  const done = tracked.reduce((a, s) => a + s.done, 0);
  const total = tracked.reduce((a, s) => a + s.total, 0);
  const perfect = tracked.filter((s) => s.done === s.total).length;
  const ratings = [...summaries.values()].map((s) => s.skinRating).filter((r): r is number => r !== null);
  const avgSkin = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : null;

  const concernCounts = new Map<string, number>();
  for (const s of summaries.values()) for (const c of s.concerns) concernCounts.set(c, (concernCounts.get(c) ?? 0) + 1);
  const topConcerns = [...concernCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const notes = [...summaries.values()].filter((s) => s.note).sort((a, b) => b.date.localeCompare(a.date));

  const arrow = "grid size-10 place-items-center rounded-full border border-line bg-surface text-muted hover:text-ink";
  const isCurrent = month === today.slice(0, 7);

  return (
    <div className="space-y-8">
      <PageHeader
        title="History"
        description="Every day you've tracked. Tap a day to see its steps and journal."
        actions={
          <a href="/api/export/history" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Download aria-hidden /> Export CSV
          </a>
        }
      />

      <Card className="p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">{formatKey(start, { month: "long", year: "numeric" })}</h2>
          <nav aria-label="Month" className="flex items-center gap-2">
            <Link href={`/calendar?month=${shiftMonth(month, -1)}`} className={arrow} aria-label="Previous month">
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
            {!isCurrent ? (
              <Link href="/calendar" className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold">
                This month
              </Link>
            ) : null}
            <Link href={`/calendar?month=${shiftMonth(month, 1)}`} className={arrow} aria-label="Next month">
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </nav>
        </div>
        <MonthView month={month} today={today} summaries={summaries} />
      </Card>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Steps done", value: total ? `${Math.round((done / total) * 100)}%` : "–" },
          { label: "Days with every step", value: String(perfect) },
          { label: "Average skin", value: avgSkin ? `${avgSkin} / 5` : "–" },
          {
            label: "Most noted",
            value: topConcerns.length ? topConcerns.map(([c]) => CONCERN_LABELS[c] ?? c).join(", ") : "–",
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
            <dt className="text-[13px] text-muted">{stat.label}</dt>
            <dd className="mt-1 font-display text-xl font-bold">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {notes.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl font-bold">Notes this month</h2>
          <ul className="mt-4 space-y-3">
            {notes.map((s) => (
              <li key={s.date}>
                <Link href={`/daily/${s.date}`} className="block rounded-2xl border border-line bg-surface p-4 hover:bg-surface-2">
                  <p className="text-[13px] font-bold text-muted">{formatKey(s.date, { weekday: "long", day: "numeric", month: "long" })}</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-line">{s.note}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
