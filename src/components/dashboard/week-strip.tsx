import Link from "next/link";
import { Card } from "@/components/ui/card";
import { dayPercent, type DayStat } from "@/lib/stats";
import { parseDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function dayColor(percent: number | null, future = false) {
  if (future) return "bg-slate-100 text-slate-400";
  if (percent === null) return "bg-slate-100 text-slate-500";
  if (percent === 100) return "bg-emerald-500 text-white";
  if (percent >= 50) return "bg-sky-400 text-white";
  if (percent > 0) return "bg-sky-200 text-sky-900";
  return "bg-rose-100 text-rose-700";
}

export function WeekStrip({ days, today, weekPercent }: { days: Array<{ date: string; stat: DayStat | null }>; today: string; weekPercent: number | null }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">This week</h2>
        <span className="text-sm text-slate-500">{weekPercent === null ? "No data yet" : `${weekPercent}% complete`}</span>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-2">
        {days.map(({ date, stat }, i) => {
          const future = date > today;
          const pct = stat ? dayPercent(stat) : null;
          return (
            <Link
              key={date}
              href={future ? "#" : `/daily/${date}`}
              aria-disabled={future}
              className={cn("flex flex-col items-center gap-1.5", future && "pointer-events-none")}
              title={pct === null ? date : `${date}: ${pct}%`}
            >
              <span className={cn("text-xs", date === today ? "font-bold text-sky-600" : "text-slate-500")}>{LETTERS[i]}</span>
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold",
                  dayColor(pct, future),
                  date === today && "ring-2 ring-sky-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-800",
                )}
              >
                {parseDateKey(date)!.getUTCDate()}
              </span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
