import Link from "next/link";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDaysToKey, daysInMonth, keyToDate } from "@/lib/dates";
import type { DaySummary } from "@/lib/stats";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Completion → fill strength. Five steps so the grid reads at a glance. */
function fill(pct: number) {
  if (pct >= 1) return "bg-sage text-white dark:text-[#0f1714]";
  if (pct >= 0.75) return "bg-sage/70 text-white dark:text-[#0f1714]";
  if (pct >= 0.5) return "bg-sage/45";
  if (pct > 0) return "bg-sage/20";
  return "bg-surface-2";
}

export function MonthView({
  month,
  today,
  summaries,
}: {
  month: string; // yyyy-MM
  today: string;
  summaries: Map<string, DaySummary>;
}) {
  const first = `${month}-01`;
  const lead = (keyToDate(first).getUTCDay() + 6) % 7; // Monday-first offset
  const count = daysInMonth(month);
  const days = Array.from({ length: count }, (_, i) => addDaysToKey(first, i));

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-[12px] font-bold text-muted sm:gap-2">
        {WEEKDAYS.map((d) => (
          <span key={d}>
            <span className="sm:hidden">{d[0]}</span>
            <span className="hidden sm:inline">{d}</span>
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: lead }).map((_, i) => (
          <li key={`pad-${i}`} aria-hidden />
        ))}
        {days.map((key) => {
          const s = summaries.get(key);
          const future = key > today;
          const pct = s && s.total ? s.done / s.total : 0;
          const label = future
            ? `${key}, upcoming`
            : s?.total
              ? `${key}: ${s.done} of ${s.total} steps${s.skinRating ? `, skin ${s.skinRating} of 5` : ""}`
              : `${key}: nothing tracked`;

          return (
            <li key={key}>
              <Link
                href={`/daily/${key}`}
                aria-label={label}
                className={cn(
                  "relative flex aspect-square flex-col justify-between rounded-xl p-1.5 text-left transition-[filter] hover:brightness-95 sm:p-2",
                  future ? "border border-dashed border-line text-muted" : fill(pct),
                  key === today && "ring-2 ring-ink ring-offset-2 ring-offset-surface",
                )}
              >
                <span className="text-[13px] font-bold sm:text-sm">{Number(key.slice(8))}</span>
                <span className="flex items-end justify-between gap-1">
                  {s?.skinRating ? (
                    <span className="hidden text-[11px] font-bold opacity-80 sm:inline" aria-hidden>
                      skin {s.skinRating}
                    </span>
                  ) : (
                    <span />
                  )}
                  {s?.mediaCount ? <Camera className="size-3 opacity-80" aria-hidden /> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          Less
          {[0, 0.3, 0.6, 0.8, 1].map((p) => (
            <span key={p} className={cn("size-3.5 rounded", fill(p))} aria-hidden />
          ))}
          All steps done
        </span>
        <span className="flex items-center gap-1.5">
          <Camera className="size-3.5" aria-hidden /> Photo or video
        </span>
      </div>
    </div>
  );
}
