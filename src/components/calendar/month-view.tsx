import Link from "next/link";
import { Camera } from "lucide-react";
import { Card } from "@/components/ui/card";
import { dayColor } from "@/components/dashboard/week-strip";
import { SKIN_FACES } from "@/lib/faces";
import { dayPercent, type DayStat } from "@/lib/stats";
import { cn } from "@/lib/utils";

type Day = DayStat & { skinRating: number | null; hasNote: boolean; hasPhoto: boolean };

export function MonthView({ year, month, today, days }: { year: number; month: number; today: string; days: Day[] }) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const firstDow = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // Mon=0
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<string | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: count }, (_, i) => `${year}-${String(month).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`),
  ];

  return (
    <Card className="p-3 sm:p-5">
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 sm:gap-2">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {cells.map((key, i) => {
          if (!key) return <span key={`blank-${i}`} />;
          const day = byDate.get(key);
          const future = key > today;
          const pct = day ? dayPercent(day) : null;
          return (
            <Link
              key={key}
              href={`/daily/${key}`}
              className={cn(
                "flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border text-xs transition-all hover:scale-105 sm:aspect-auto sm:min-h-20",
                key === today ? "border-sky-500 ring-1 ring-sky-500" : "border-slate-200",
                future ? "bg-white text-slate-400" : "bg-white",
              )}
            >
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold", dayColor(pct, future))}>{Number(key.slice(8))}</span>
              <span className="flex h-4 items-center gap-0.5 text-[11px] leading-none">
                {day?.skinRating ? <span aria-label={`Skin ${day.skinRating}/5`}>{SKIN_FACES[day.skinRating - 1]}</span> : null}
                {day?.hasPhoto ? <Camera className="h-3 w-3 text-pink-500" aria-label="Has photo" /> : null}
                {pct !== null ? <span className="hidden text-slate-500 sm:inline">{pct}%</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-emerald-500" /> All done</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-sky-400" /> Half or more</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-sky-200" /> Some</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-rose-100" /> Missed</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-slate-100" /> No data</span>
      </div>
    </Card>
  );
}
