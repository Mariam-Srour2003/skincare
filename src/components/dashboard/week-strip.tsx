import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatKey } from "@/lib/dates";

type Day = { date: string; done: number; total: number };

/** Seven days, each a ring that fills with that day's completion. */
export function WeekStrip({ days, today }: { days: Day[]; today: string }) {
  return (
    <ol className="grid grid-cols-7 gap-1 sm:gap-2">
      {days.map((day) => {
        const pct = day.total ? day.done / day.total : 0;
        const isToday = day.date === today;
        const future = day.date > today;
        const perfect = day.total > 0 && day.done === day.total;
        const r = 15;
        const c = 2 * Math.PI * r;
        const label = future
          ? `${formatKey(day.date, { weekday: "long" })}, upcoming`
          : day.total
            ? `${formatKey(day.date, { weekday: "long" })}: ${day.done} of ${day.total} steps`
            : `${formatKey(day.date, { weekday: "long" })}: nothing tracked`;

        return (
          <li key={day.date}>
            <Link
              href={`/daily/${day.date}`}
              aria-label={label}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl py-2 transition-colors hover:bg-surface-2",
                isToday && "bg-surface-2",
                future && "opacity-50",
              )}
            >
              <span className={cn("text-[12px] font-bold", isToday ? "text-ink" : "text-muted")}>
                {formatKey(day.date, { weekday: "narrow" })}
              </span>
              <span className="relative grid size-10 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
                  {pct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r={r}
                      fill={perfect ? "var(--sage)" : "none"}
                      stroke="var(--sage)"
                      strokeWidth="3"
                      strokeDasharray={`${pct * c} ${c}`}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <span className={cn("relative text-sm font-bold", perfect && "text-white dark:text-[#0f1714]")}>
                  {Number(day.date.slice(8))}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
