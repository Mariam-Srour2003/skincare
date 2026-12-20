import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, keyRange, keyToDate, todayKey } from "@/lib/dates";
import { getDaySummaries, getStreaks } from "@/lib/stats";
import { CONCERN_LABELS } from "@/lib/constants";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { CompletionBars, SkinStressLines } from "@/components/insights/charts";
import { cn } from "@/lib/utils";

export const metadata = { title: "Insights" };

const RANGES = [
  { days: 14, label: "2 weeks" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

function avg(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

function Compare({ rows, max = 5 }: { rows: Array<{ label: string; value: number | null; n: number }>; max?: number }) {
  return (
    <dl className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-sm">
            <dt>{r.label}</dt>
            <dd className="font-bold">
              {r.value !== null ? r.value.toFixed(1) : "–"}
              <span className="font-normal text-muted"> ({r.n} {r.n === 1 ? "day" : "days"})</span>
            </dd>
          </div>
          <div className="mt-1 h-2 rounded-full bg-surface-2">
            {r.value !== null ? (
              <div className="h-full rounded-full bg-[var(--chart-skin)]" style={{ width: `${(r.value / max) * 100}%` }} />
            ) : null}
          </div>
        </div>
      ))}
    </dl>
  );
}

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { range } = await searchParams;
  const rangeDays = RANGES.find((r) => String(r.days) === range)?.days ?? 30;
  const today = todayKey(user.timezone);
  const start = addDaysToKey(today, -(rangeDays - 1));
  const keys = keyRange(start, today);

  const [summaries, streaks, usage, products] = await Promise.all([
    getDaySummaries(user.id, start, today),
    getStreaks(user.id, today),
    prisma.dailyLogItem.groupBy({
      by: ["productId", "completed"],
      where: { dailyLog: { userId: user.id, date: { gte: keyToDate(start), lte: keyToDate(today) } } },
      _count: { _all: true },
    }),
    prisma.product.findMany({ where: { userId: user.id }, select: { id: true, name: true, brand: true } }),
  ]);

  const days = keys.map((date) => {
    const s = summaries.get(date);
    return { date, done: s?.done ?? 0, total: s?.total ?? 0, pct: s && s.total ? s.done / s.total : null };
  });
  const tracked = days.filter((d) => d.total > 0);
  const sum = (f: (s: NonNullable<ReturnType<typeof summaries.get>>) => number) =>
    [...summaries.values()].reduce((a, s) => a + f(s), 0);
  const overall = sum((s) => s.total) ? Math.round((sum((s) => s.done) / sum((s) => s.total)) * 100) : null;
  const morning = sum((s) => s.morningTotal) ? Math.round((sum((s) => s.morningDone) / sum((s) => s.morningTotal)) * 100) : null;
  const night = sum((s) => s.nightTotal) ? Math.round((sum((s) => s.nightDone) / sum((s) => s.nightTotal)) * 100) : null;

  const points = keys.map((date) => {
    const s = summaries.get(date);
    return { date, skin: s?.skinRating ?? null, stress: s?.stressLevel ?? null };
  });
  const hasCheckins = points.some((p) => p.skin !== null || p.stress !== null);

  const all = [...summaries.values()];
  const skinWhere = (pred: (s: (typeof all)[number]) => boolean) => {
    const v = all.filter((s) => s.skinRating !== null && pred(s)).map((s) => s.skinRating!);
    return { value: avg(v), n: v.length };
  };
  const stressRows = [
    { label: "Calm days (stress 1–2)", ...skinWhere((s) => s.stressLevel !== null && s.stressLevel <= 2) },
    { label: "Some stress (3)", ...skinWhere((s) => s.stressLevel === 3) },
    { label: "Stressful days (4–5)", ...skinWhere((s) => s.stressLevel !== null && s.stressLevel >= 4) },
  ];
  const sleepRows = [
    { label: "Under 7 hours of sleep", ...skinWhere((s) => s.sleepHours !== null && s.sleepHours < 7) },
    { label: "7 hours or more", ...skinWhere((s) => s.sleepHours !== null && s.sleepHours >= 7) },
  ];
  const routineRows = [
    { label: "All steps done", ...skinWhere((s) => s.total > 0 && s.done === s.total) },
    { label: "Some steps missed", ...skinWhere((s) => s.total > 0 && s.done < s.total) },
  ];
  const enough = (rows: Array<{ n: number }>) => rows.filter((r) => r.n > 0).length >= 2;

  const concernCounts = new Map<string, number>();
  for (const s of all) for (const c of s.concerns) concernCounts.set(c, (concernCounts.get(c) ?? 0) + 1);
  const concerns = [...concernCounts.entries()].sort((a, b) => b[1] - a[1]);
  const maxConcern = concerns[0]?.[1] ?? 1;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const perProduct = new Map<string, { done: number; planned: number }>();
  for (const u of usage) {
    const e = perProduct.get(u.productId) ?? { done: 0, planned: 0 };
    e.planned += u._count._all;
    if (u.completed) e.done += u._count._all;
    perProduct.set(u.productId, e);
  }
  const productRows = [...perProduct.entries()]
    .map(([id, v]) => ({ id, ...v, product: productMap.get(id) }))
    .filter((r) => r.product)
    .sort((a, b) => a.done / a.planned - b.done / b.planned);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Insights"
        description="How consistent you've been, and what seems to go with better skin days."
        actions={
          <nav aria-label="Range" className="inline-flex rounded-full border border-line bg-surface p-0.5">
            {RANGES.map((r) => (
              <Link
                key={r.days}
                href={`/insights?range=${r.days}`}
                aria-current={r.days === rangeDays ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-bold",
                  r.days === rangeDays ? "bg-surface-2 text-ink" : "text-muted hover:text-ink",
                )}
              >
                {r.label}
              </Link>
            ))}
          </nav>
        }
      />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Steps done", value: overall !== null ? `${overall}%` : "–" },
          { label: "Morning / night", value: morning !== null || night !== null ? `${morning ?? "–"}% / ${night ?? "–"}%` : "–" },
          { label: "Days tracked", value: `${tracked.length} of ${rangeDays}` },
          { label: "Current / best streak", value: `${streaks.current} / ${streaks.best}` },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-4">
            <dt className="text-[13px] text-muted">{s.label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Consistency" description="Share of planned steps done each day" />
        <div className="mt-4">
          <CompletionBars days={days} />
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Skin and stress" description="From your daily check-ins" />
        <div className="mt-4">
          {hasCheckins ? (
            <SkinStressLines points={points} />
          ) : (
            <p className="text-sm text-muted">
              No check-ins in this period. Rate your skin and stress on the{" "}
              <Link href="/dashboard" className="font-bold text-sage underline-offset-4 hover:underline">
                Today
              </Link>{" "}
              screen and they&apos;ll show up here.
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { title: "Skin by stress", rows: stressRows },
          { title: "Skin by sleep", rows: sleepRows },
          { title: "Skin by routine", rows: routineRows },
        ].map((block) => (
          <Card key={block.title} className="p-5 sm:p-6">
            <CardHeader title={block.title} description="Average skin rating, 1 to 5" />
            <div className="mt-4">
              {enough(block.rows) ? (
                <Compare rows={block.rows} />
              ) : (
                <p className="text-sm text-muted">Needs a few more check-ins to compare.</p>
              )}
            </div>
          </Card>
        ))}
      </div>
      <p className="-mt-4 text-[13px] text-muted">
        These show what happened together, not what caused what. A few weeks of check-ins make them more reliable.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="What you noticed" description="Concerns ticked in your journal" />
          {concerns.length ? (
            <ul className="mt-4 space-y-2.5">
              {concerns.map(([c, n]) => (
                <li key={c} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
                  <span>{CONCERN_LABELS[c] ?? c}</span>
                  <span className="h-2 rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-sage" style={{ width: `${(n / maxConcern) * 100}%` }} />
                  </span>
                  <span className="text-right font-bold">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Nothing noted in this period.</p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Products" description="Times used out of times planned, least consistent first" />
          {productRows.length ? (
            <ul className="mt-4 divide-y divide-line">
              {productRows.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/products/${r.id}`} className="min-w-0 truncate font-bold hover:underline">
                    {r.product!.name}
                  </Link>
                  <span className="shrink-0">
                    <span className="font-bold">{r.done}</span>
                    <span className="text-muted"> / {r.planned} ({Math.round((r.done / r.planned) * 100)}%)</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">No routine steps tracked in this period.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
