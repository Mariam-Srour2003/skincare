import Link from "next/link";
import { Camera, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { addDays, parseDateKey, todayKey, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { average, computeInsights, currentStreak, dayPercent, longestStreak, rangePercent, type JournalDay } from "@/lib/stats";
import { CONCERN_LABELS, parseConcerns } from "@/lib/skincare";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TrendChart } from "@/components/progress/trend-chart";
import { PhotoCompare } from "@/components/progress/photo-compare";
import { PhotoUploader } from "@/components/photos/photo-uploader";
import { cn } from "@/lib/utils";

const RANGES = { "30": 30, "90": 90, "365": 365 } as const;

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const rangeKey = (await searchParams).range as keyof typeof RANGES;
  const days = RANGES[rangeKey] ?? 30;
  const today = todayKey(user.timezone);
  const from = addDays(today, -(days - 1));

  const [logs, photos] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { userId: user.id, date: { gte: parseDateKey(from)!, lte: parseDateKey(today)! } },
      include: { items: { select: { completed: true, skipped: true } } },
      orderBy: { date: "asc" },
    }),
    prisma.progressPhoto.findMany({ where: { userId: user.id }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
  ]);

  const stats = logs.map((l) => ({
    date: toDateKey(l.date),
    total: l.items.length,
    done: l.items.filter((i) => i.completed).length,
    skipped: l.items.filter((i) => i.skipped).length,
  }));
  const statByDate = new Map(stats.map((s) => [s.date, s]));
  const logByDate = new Map(logs.map((l) => [toDateKey(l.date), l]));

  const journal: JournalDay[] = logs.map((l) => ({
    date: toDateKey(l.date),
    skinRating: l.skinRating,
    mood: l.mood,
    stress: l.stress,
    sleepHours: l.sleepHours,
    waterGlasses: l.waterGlasses,
    concerns: parseConcerns(l.concerns).map((c) => CONCERN_LABELS[c]),
    completion: dayPercent(statByDate.get(toDateKey(l.date))),
  }));

  const points = Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    const log = logByDate.get(date);
    return { date, skin: log?.skinRating ?? null, stress: log?.stress ?? null, completion: dayPercent(statByDate.get(date)) };
  });

  const insights = computeInsights(journal);
  const ratedDays = journal.filter((d) => d.skinRating !== null).length;

  const summary = [
    { label: "Routine done", value: rangePercent(stats.filter((s) => s.date <= today)), suffix: "%" },
    { label: "Avg skin", value: average(journal.map((d) => d.skinRating)), suffix: "/5" },
    { label: "Avg stress", value: average(journal.map((d) => d.stress)), suffix: "/5" },
    { label: "Avg sleep", value: average(journal.map((d) => d.sleepHours)), suffix: "h" },
    { label: "Streak", value: currentStreak(stats, today), suffix: "d" },
    { label: "Best streak", value: longestStreak(stats), suffix: "d" },
  ];

  return (
    <section className="space-y-5">
      <PageHeader
        title="Progress"
        subtitle="How your skin, habits and routine move together."
        actions={
          <div className="flex rounded-xl bg-slate-100 p-1 text-sm">
            {Object.keys(RANGES).map((r) => (
              <Link
                key={r}
                href={`/progress?range=${r}`}
                className={cn("rounded-lg px-3 py-1.5 font-medium", String(days) === r ? "bg-white text-slate-900 shadow-sm" : "text-slate-600")}
              >
                {r === "365" ? "1y" : `${r}d`}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {summary.map((s) => (
          <Card key={s.label} className="p-3 text-center">
            <p className="section-title text-xl text-slate-900">{s.value === null ? "–" : `${s.value}${s.suffix}`}</p>
            <p className="text-[11px] text-slate-500">{s.label}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 sm:p-5">
        <h2 className="mb-3 font-semibold text-slate-900">Trends</h2>
        {ratedDays === 0 && stats.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No data in this period yet. Tick your routine and rate your skin on the <Link href="/dashboard" className="font-semibold text-sky-600">Today</Link> page.
          </p>
        ) : (
          <TrendChart points={points} />
        )}
      </Card>

      <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <Sparkles className="h-4 w-4 text-pink-500" /> Insights
        </h2>
        {insights.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {insights.map((i) => (
              <li
                key={i.title}
                className={cn(
                  "rounded-xl border p-3",
                  i.tone === "good" ? "border-emerald-200 bg-emerald-50" : i.tone === "bad" ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50",
                )}
              >
                <p className="font-semibold text-slate-900">{i.title}</p>
                <p className="text-sm text-slate-700">{i.detail}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-600">
            {ratedDays < 6
              ? `Rate your skin for a few more days (${ratedDays}/6 so far) and patterns will show up here — like how stress or sleep affects your skin.`
              : "No clear patterns yet in this period. Keep logging — the more days, the clearer the picture."}
          </p>
        )}
        <p className="text-xs text-slate-500">These are patterns in your own logs, not medical advice.</p>
      </Card>

      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Progress photos</h2>
            <p className="text-sm text-slate-600">Private to you. Weekly photos work best.</p>
          </div>
          <PhotoUploader dateKey={today} compact />
        </div>
        {photos.length ? (
          <PhotoCompare photos={photos.map((p) => ({ id: p.id, date: toDateKey(p.date), angle: p.angle, note: p.note, url: `/api/photos/${p.id}/image` }))} />
        ) : (
          <EmptyState icon={<Camera className="h-6 w-6" />} title="No photos yet" description="Take one today — same spot and light each time makes changes easy to see." />
        )}
      </Card>
    </section>
  );
}
