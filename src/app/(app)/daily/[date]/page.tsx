import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDailyLogWithItems } from "@/lib/daily-log";
import { addDays, formatDateKeyLong, parseDateKey, todayKey, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { toChecklistItems, toJournalValues } from "@/lib/serialize";
import { TodayChecklist } from "@/components/dashboard/today-checklist";
import { JournalForm } from "@/components/journal/journal-form";
import { PhotoUploader } from "@/components/photos/photo-uploader";
import { PhotoGrid } from "@/components/photos/photo-grid";
import { Card } from "@/components/ui/card";

export default async function DailyDetailPage({ params }: { params: Promise<{ date: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { date } = await params;
  const parsed = parseDateKey(date);
  if (!parsed) notFound();

  const today = todayKey(user.timezone);
  const isFuture = date > today;
  const [log, photos] = await Promise.all([
    getDailyLogWithItems(user.id, date, today),
    prisma.progressPhoto.findMany({ where: { userId: user.id, date: parsed }, orderBy: { createdAt: "asc" } }),
  ]);

  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const label = date === today ? "Today" : date === addDays(today, -1) ? "Yesterday" : date === addDays(today, 1) ? "Tomorrow" : null;

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/daily/${prev}`} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Previous day">
          <ChevronLeft className="h-6 w-6" />
        </Link>
        <div className="text-center">
          <h1 className="section-title text-xl text-slate-900 sm:text-2xl">{label ?? formatDateKeyLong(date)}</h1>
          {label ? <p className="text-sm text-slate-500">{formatDateKeyLong(date)}</p> : null}
        </div>
        <Link href={`/daily/${next}`} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Next day">
          <ChevronRight className="h-6 w-6" />
        </Link>
      </div>

      <TodayChecklist
        dateKey={date}
        items={toChecklistItems(log)}
        readOnly={isFuture}
        readOnlyReason={isFuture ? "This is what's planned. You can tick it off on the day." : undefined}
      />

      {!isFuture ? (
        <>
          <JournalForm dateKey={date} initial={toJournalValues(log)} />
          <Card className="space-y-4 p-4 sm:p-6">
            <div>
              <h2 className="section-title text-xl text-slate-900">Photos</h2>
              <p className="text-sm text-slate-600">Private — only you can see them.</p>
            </div>
            {photos.length ? (
              <PhotoGrid photos={photos.map((p) => ({ id: p.id, date: toDateKey(p.date), angle: p.angle, note: p.note, url: `/api/photos/${p.id}/image` }))} />
            ) : null}
            <PhotoUploader dateKey={date} />
          </Card>
        </>
      ) : null}

      <div className="text-center">
        <Link href="/calendar" className="text-sm font-semibold text-sky-600">
          Back to calendar
        </Link>
      </div>
    </section>
  );
}
