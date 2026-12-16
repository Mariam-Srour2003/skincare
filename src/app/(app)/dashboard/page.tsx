import Link from "next/link";
import { CalendarClock, Camera, Droplets, Flame, ListChecks, Trophy } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import { formatDateKeyLong, hourInTz, todayKey } from "@/lib/dates";
import { dayPercent } from "@/lib/stats";
import { toChecklistItems, toJournalValues } from "@/lib/serialize";
import { TodayChecklist } from "@/components/dashboard/today-checklist";
import { QuickCheckIn } from "@/components/journal/journal-form";
import { WeekStrip } from "@/components/dashboard/week-strip";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const hour = hourInTz(user.timezone);
  const data = await getDashboard(user.id, today);
  const percent = dayPercent(data.todayStat) ?? 0;
  const focusPeriod = hour >= 15 || hour < 4 ? "NIGHT" : "MORNING";
  const { onboarding } = data;
  const needsSetup = !onboarding.hasProducts || !onboarding.hasRoutines;

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm text-slate-500">{formatDateKeyLong(today)}</p>
        <h1 className="section-title text-2xl text-slate-900 sm:text-3xl">
          {greeting(hour)}, {user.name.split(" ")[0]}
        </h1>
      </div>

      {needsSetup ? (
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="section-title text-xl text-slate-900">Let&apos;s set you up</h2>
            <p className="text-sm text-slate-600">Three quick steps and your daily checklist builds itself.</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              { done: onboarding.hasProducts, href: "/products/new", Icon: Droplets, title: "Add your products", text: "Cleanser, serum, moisturizer, SPF…" },
              { done: onboarding.hasRoutines, href: "/routines/new", Icon: ListChecks, title: "Build a routine", text: "Put products in order for morning or night." },
              { done: false, href: "#check-in", Icon: Camera, title: "Check in daily", text: "Tick steps and rate your skin." },
            ].map(({ done, href, Icon, title, text }, i) => (
              <li key={title}>
                <Link href={href} className={`flex h-full gap-3 rounded-xl border p-3 transition-colors ${done ? "border-emerald-200 bg-emerald-50" : "border-slate-200 hover:border-sky-300"}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-emerald-500 text-white" : "bg-sky-100 text-sky-700"}`}>
                    {done ? "✓" : i + 1}
                  </span>
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <Icon className="h-4 w-4" /> {title}
                    </span>
                    <span className="text-xs text-slate-600">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      {data.productAlerts.length || data.routineAlerts.length ? (
        <div className="space-y-2">
          {data.productAlerts.slice(0, 3).map((a) => (
            <Alert key={a.id} tone={a.state === "expired" ? "danger" : "warning"}>
              <Link href={`/products/${a.id}/edit`} className="underline-offset-2 hover:underline">
                <strong>{a.name}</strong>{" "}
                {a.state === "expired" ? `expired ${Math.abs(a.daysLeft)} day${Math.abs(a.daysLeft) === 1 ? "" : "s"} ago` : a.daysLeft === 0 ? "expires today" : `expires in ${a.daysLeft} day${a.daysLeft === 1 ? "" : "s"}`}
                .
              </Link>
            </Alert>
          ))}
          {data.routineAlerts.slice(0, 2).map((r) => (
            <Alert key={r.routineId} tone="warning" title={`Check “${r.routineName}”`}>
              {r.warnings[0].message}{" "}
              <Link href={`/routines/${r.routineId}/edit`} className="font-semibold underline">
                Review
              </Link>
            </Alert>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-[auto_1fr]">
        <Card className="flex items-center gap-5 p-5">
          <ProgressRing percent={percent} label="today" />
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <Flame className="h-4 w-4 text-orange-500" />
              <span>
                <strong className="text-slate-900">{data.streak}</strong> day streak
              </span>
            </p>
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>
                Best: <strong className="text-slate-900">{data.bestStreak}</strong> days
              </span>
            </p>
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <CalendarClock className="h-4 w-4 text-sky-500" />
              <span>
                30 days: <strong className="text-slate-900">{data.monthPercent ?? "–"}{data.monthPercent !== null ? "%" : ""}</strong>
              </span>
            </p>
          </div>
        </Card>
        <WeekStrip days={data.week} today={today} weekPercent={data.weekPercent} />
      </div>

      <TodayChecklist dateKey={today} items={toChecklistItems(data.log)} focusPeriod={focusPeriod} />

      <div id="check-in" className="scroll-mt-24">
        <QuickCheckIn dateKey={today} initial={toJournalValues(data.log)} />
      </div>

      {onboarding.hasRoutines && !onboarding.hasPhotos ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-slate-700">
            <Camera className="mr-1.5 inline h-4 w-4 text-pink-500" />
            Take a first progress photo — in a few weeks you&apos;ll be glad you did.
          </p>
          <Link href="/progress">
            <Button size="sm" variant="secondary">Add photo</Button>
          </Link>
        </Card>
      ) : null}
    </section>
  );
}
