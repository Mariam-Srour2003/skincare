import { addDays } from "@/lib/dates";

export type DayStat = {
  date: string; // YYYY-MM-DD
  total: number;
  done: number;
  skipped: number;
};

/** Steps that still count toward completion (skipped ones are excused). */
export function countable(stat: DayStat) {
  return Math.max(stat.total - stat.skipped, 0);
}

export function dayPercent(stat: DayStat | undefined): number | null {
  if (!stat || stat.total === 0) return null;
  const c = countable(stat);
  if (c === 0) return 100;
  return Math.round((stat.done / c) * 100);
}

export function isComplete(stat: DayStat | undefined) {
  return !!stat && stat.total > 0 && stat.done + stat.skipped >= stat.total;
}

/**
 * Current streak of complete days, ending today.
 * - Today only counts if it is already complete; an unfinished today doesn't break the streak.
 * - A past day with no log (app not opened) or with unfinished steps breaks it.
 * - A day with no planned steps (no routine that day) is neutral.
 */
export function currentStreak(stats: DayStat[], today: string): number {
  const byDate = new Map(stats.map((s) => [s.date, s]));
  const earliest = stats.reduce<string | null>((min, s) => (min === null || s.date < min ? s.date : min), null);
  if (!earliest) return 0;

  let streak = 0;
  let cursor = today;
  const todayStat = byDate.get(today);
  if (isComplete(todayStat)) streak++;
  cursor = addDays(today, -1);

  while (cursor >= earliest) {
    const stat = byDate.get(cursor);
    if (stat && stat.total === 0) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!isComplete(stat)) break;
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(stats: DayStat[]): number {
  const sorted = [...stats].sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const s of sorted) {
    if (s.total === 0) {
      prev = s.date;
      continue;
    }
    const contiguous = prev !== null && addDays(prev, 1) === s.date;
    if (isComplete(s)) {
      run = contiguous || run === 0 ? run + 1 : 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
    prev = s.date;
  }
  return best;
}

export function rangePercent(stats: DayStat[]): number | null {
  const total = stats.reduce((acc, s) => acc + countable(s), 0);
  if (!total) return null;
  const done = stats.reduce((acc, s) => acc + Math.min(s.done, countable(s)), 0);
  return Math.round((done / total) * 100);
}

export function average(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

export type JournalDay = {
  date: string;
  skinRating: number | null;
  mood: number | null;
  stress: number | null;
  sleepHours: number | null;
  waterGlasses: number | null;
  concerns: string[];
  completion: number | null; // 0-100, null if nothing planned
};

export type Insight = { title: string; detail: string; tone: "good" | "bad" | "neutral" };

const MIN_SAMPLES = 3;

function compare(
  days: JournalDay[],
  splitA: (d: JournalDay) => boolean,
  splitB: (d: JournalDay) => boolean,
): { a: number; b: number; nA: number; nB: number } | null {
  const rated = days.filter((d) => d.skinRating !== null);
  const A = rated.filter(splitA);
  const B = rated.filter(splitB);
  if (A.length < MIN_SAMPLES || B.length < MIN_SAMPLES) return null;
  return { a: average(A.map((d) => d.skinRating))!, b: average(B.map((d) => d.skinRating))!, nA: A.length, nB: B.length };
}

/**
 * Simple, honest correlations from the user's own journal. Only reported when there are
 * at least 3 rated days on each side and the difference is noticeable (≥ 0.5 on a 1-5 scale).
 */
export function computeInsights(days: JournalDay[]): Insight[] {
  const out: Insight[] = [];

  const routine = compare(days, (d) => d.completion !== null && d.completion >= 80, (d) => d.completion !== null && d.completion < 80);
  if (routine && Math.abs(routine.a - routine.b) >= 0.5) {
    out.push({
      title: routine.a > routine.b ? "Consistency is paying off" : "Routine days vs skin",
      detail: `Your skin averaged ${routine.a}/5 on days you finished your routine, vs ${routine.b}/5 on days you didn't.`,
      tone: routine.a > routine.b ? "good" : "neutral",
    });
  }

  const stress = compare(days, (d) => d.stress !== null && d.stress >= 4, (d) => d.stress !== null && d.stress <= 2);
  if (stress && Math.abs(stress.a - stress.b) >= 0.5) {
    out.push({
      title: stress.a < stress.b ? "Stress shows on your skin" : "Stress and skin",
      detail: `On high-stress days your skin averaged ${stress.a}/5, vs ${stress.b}/5 on calm days.`,
      tone: stress.a < stress.b ? "bad" : "neutral",
    });
  }

  const sleep = compare(days, (d) => d.sleepHours !== null && d.sleepHours >= 7, (d) => d.sleepHours !== null && d.sleepHours < 7);
  if (sleep && Math.abs(sleep.a - sleep.b) >= 0.5) {
    out.push({
      title: sleep.a > sleep.b ? "Sleep helps" : "Sleep and skin",
      detail: `After 7+ hours of sleep your skin averaged ${sleep.a}/5, vs ${sleep.b}/5 with less sleep.`,
      tone: sleep.a > sleep.b ? "good" : "neutral",
    });
  }

  const counts = new Map<string, number>();
  for (const d of days) for (const c of d.concerns) counts.set(c, (counts.get(c) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= MIN_SAMPLES) {
    out.push({ title: "Most logged concern", detail: `${top[0]} — logged on ${top[1]} days.`, tone: "neutral" });
  }

  // Trend: first half vs second half of the rated period
  const rated = days.filter((d) => d.skinRating !== null).sort((a, b) => a.date.localeCompare(b.date));
  if (rated.length >= 6) {
    const half = Math.floor(rated.length / 2);
    const early = average(rated.slice(0, half).map((d) => d.skinRating))!;
    const late = average(rated.slice(half).map((d) => d.skinRating))!;
    if (Math.abs(late - early) >= 0.4) {
      out.push({
        title: late > early ? "Your skin is improving" : "Your skin has had a rougher stretch",
        detail: `Average skin rating went from ${early}/5 to ${late}/5 over this period.`,
        tone: late > early ? "good" : "bad",
      });
    }
  }

  return out;
}
