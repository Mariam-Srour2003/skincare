import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDailyLogWithItems, getDayOfWeek } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, formatKey, isDateKey, keyToDate, todayKey } from "@/lib/dates";
import { parseConcerns } from "@/lib/stats";
import { TodayChecklist, type ChecklistItem } from "@/components/dashboard/today-checklist";
import { DayJournal } from "@/components/daily/day-journal";
import { MediaUploader } from "@/components/media/media-uploader";
import { MediaGrid, type MediaItem } from "@/components/media/media-grid";
import { keyFromDate } from "@/lib/dates";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  return { title: isDateKey(date) ? formatKey(date, { month: "long", day: "numeric", year: "numeric" }) : "Day" };
}

export default async function DailyDetailPage({ params }: { params: Promise<{ date: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { date } = await params;
  if (!isDateKey(date)) notFound();

  const today = todayKey(user.timezone);
  const future = date > today;
  const prev = addDaysToKey(date, -1);
  const next = addDaysToKey(date, 1);

  // Don't create logs for future days; just preview what's planned.
  const log = future
    ? null
    : await getDailyLogWithItems(user.id, keyToDate(date), { todayKey: today });

  const preview = future ? await previewPlanned(user.id, date) : [];
  const media: MediaItem[] = future
    ? []
    : (
        await prisma.progressMedia.findMany({
          where: { userId: user.id, date: keyToDate(date) },
          orderBy: { createdAt: "asc" },
        })
      ).map((m) => ({ ...m, date: keyFromDate(m.date) }));

  const navClass =
    "grid size-10 place-items-center rounded-full border border-line bg-surface text-muted hover:text-ink";

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/calendar?month=${date.slice(0, 7)}`} className="text-sm font-bold text-sage underline-offset-4 hover:underline">
            {formatKey(date, { month: "long", year: "numeric" })}
          </Link>
          <h1 className="mt-1 font-display text-[2.25rem] font-bold sm:text-5xl">
            {date === today ? "Today" : formatKey(date, { weekday: "long", day: "numeric", month: "long" })}
          </h1>
          {date === today ? (
            <p className="mt-1 text-muted">{formatKey(date, { weekday: "long", day: "numeric", month: "long" })}</p>
          ) : null}
        </div>
        <nav aria-label="Day" className="flex items-center gap-2">
          <Link href={`/daily/${prev}`} className={navClass} aria-label="Previous day">
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          {date !== today ? (
            <Link href={`/daily/${today}`} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold">
              Today
            </Link>
          ) : null}
          <Link href={`/daily/${next}`} className={cn(navClass)} aria-label="Next day">
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </nav>
      </header>

      {future ? (
        <>
          <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
            This day hasn&apos;t happened yet. Here&apos;s what your routines have planned for it.
          </p>
          <TodayChecklist key={date} dateKey={date} items={preview} readOnly />
        </>
      ) : (
        <>
          <TodayChecklist key={date} dateKey={date} items={log!.items as unknown as ChecklistItem[]} />
          <Card id="photos" className="scroll-mt-24 p-5 sm:p-6">
            <CardHeader
              title="Photos and videos"
              description={
                media.length
                  ? `${media.length} saved for this day`
                  : "How your skin looked this day. You can add them later too."
              }
            />
            {media.length ? (
              <div className="mt-5">
                <MediaGrid items={media} today={today} />
              </div>
            ) : null}
            <div className="mt-6 border-t border-line pt-5">
              <MediaUploader today={today} fixedDate={date} compact />
            </div>
          </Card>
          <Card className="p-5 sm:p-6">
            <CardHeader title="Journal" description="How your skin and day went. Everything here is optional." />
            <div className="mt-6">
              <DayJournal
                key={date}
                dateKey={date}
                initial={{
                  note: log!.note,
                  skinRating: log!.skinRating,
                  stressLevel: log!.stressLevel,
                  sleepHours: log!.sleepHours,
                  waterGlasses: log!.waterGlasses,
                  concerns: parseConcerns(log!.concerns),
                }}
              />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

/** What the routines would schedule for a future day, without writing anything. */
async function previewPlanned(userId: string, date: string): Promise<ChecklistItem[]> {
  const dayOfWeek = getDayOfWeek(keyToDate(date));
  const routines = await prisma.routine.findMany({
    where: { userId, archivedAt: null, OR: [{ days: { some: { dayOfWeek } } }, { isDefault: true }] },
    include: { days: true, items: { include: { product: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: [{ isDefault: "asc" }, { createdAt: "desc" }],
  });
  const chosen = new Map<string, (typeof routines)[number]>();
  for (const r of routines) if (r.days.some((d) => d.dayOfWeek === dayOfWeek) && !chosen.has(r.period)) chosen.set(r.period, r);
  for (const r of routines) if (r.isDefault && !chosen.has(r.period)) chosen.set(r.period, r);

  return [...chosen.values()].flatMap((r) =>
    r.items
      .filter((i) => i.product.isActive)
      .map((i) => ({
        id: i.id,
        productId: i.productId,
        completed: false,
        routinePeriod: r.period,
        routineName: r.name,
        plannedOrder: i.displayOrder,
        plannedNote: i.instructions,
        product: { name: i.product.name, brand: i.product.brand, imageUrl: i.product.imageUrl },
      })),
  );
}
