/**
 * Date helpers. Every "day" in the app is a calendar date (YYYY-MM-DD) in the
 * user's own timezone, stored in the DB as UTC midnight of that date.
 * Never use `new Date()` directly to decide what "today" is — use `todayKey(tz)`.
 */

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimezone(tz: string | null | undefined): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Calendar date key (YYYY-MM-DD) for an instant, as seen in `tz`. */
export function dateKeyInTz(instant: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimezone(tz) ? tz : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function todayKey(tz: string, now: Date = new Date()): string {
  return dateKeyInTz(now, tz);
}

/** Current hour (0-23) in `tz`. */
export function hourInTz(tz: string, now: Date = new Date()): number {
  const h = new Intl.DateTimeFormat("en-US", {
    timeZone: isValidTimezone(tz) ? tz : "UTC",
    hour: "numeric",
    hourCycle: "h23",
  }).format(now);
  return Number(h) % 24;
}

/** Strictly parses YYYY-MM-DD into a UTC-midnight Date, or null if invalid (e.g. 2026-02-30). */
export function parseDateKey(key: string): Date | null {
  if (!DATE_KEY_RE.test(key)) return null;
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date;
}

/** UTC-midnight Date -> YYYY-MM-DD. */
export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  const date = parseDateKey(key);
  if (!date) throw new Error(`Invalid date key: ${key}`);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
}

export function addMonthsToDate(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

/** Whole days from `fromKey` to `toKey` (positive if toKey is later). */
export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Monday of the week containing `key`. */
export function startOfWeekKey(key: string): string {
  const date = parseDateKey(key)!;
  const dow = (date.getUTCDay() + 6) % 7; // Mon=0
  return addDays(key, -dow);
}

export const WEEKDAY_ENUM = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;

export function weekdayOfKey(key: string): (typeof WEEKDAY_ENUM)[number] {
  return WEEKDAY_ENUM[parseDateKey(key)!.getUTCDay()];
}

/** "YYYY-MM" for month navigation. Returns null if malformed. */
export function parseMonthKey(key: string | undefined | null): { year: number; month: number } | null {
  if (!key || !/^\d{4}-\d{2}$/.test(key)) return null;
  const [year, month] = key.split("-").map(Number);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function formatDateKeyLong(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateKeyShort(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}
