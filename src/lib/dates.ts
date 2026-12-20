/**
 * Date helpers. Daily logs are stored as UTC-midnight dates that represent a
 * calendar day ("2026-12-21"), so all conversions go through a yyyy-MM-dd key.
 * "Today" is resolved in the user's own timezone, so the day doesn't roll over
 * at UTC midnight (e.g. 2am in Beirut).
 */

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimezone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** yyyy-MM-dd for the given instant, as seen in the given timezone. */
export function dateKeyInTz(instant: Date, timezone = "UTC") {
  const tz = isValidTimezone(timezone) ? timezone : "UTC";
  // en-CA formats as yyyy-MM-dd
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

export function todayKey(timezone = "UTC") {
  return dateKeyInTz(new Date(), timezone);
}

/** Current hour (0-23) in the given timezone. */
export function hourInTz(timezone = "UTC") {
  const tz = isValidTimezone(timezone) ? timezone : "UTC";
  const h = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date());
  return Number(h) % 24;
}

export function isDateKey(value: string) {
  if (!KEY_RE.test(value)) return false;
  const d = keyToDate(value);
  return !Number.isNaN(d.getTime()) && keyFromDate(d) === value;
}

/** UTC-midnight Date for a yyyy-MM-dd key. */
export function keyToDate(key: string) {
  return new Date(`${key}T00:00:00.000Z`);
}

/** yyyy-MM-dd for a stored (UTC-midnight) date. */
export function keyFromDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function addDaysToKey(key: string, days: number) {
  const d = keyToDate(key);
  d.setUTCDate(d.getUTCDate() + days);
  return keyFromDate(d);
}

/** Inclusive list of keys from start to end. */
export function keyRange(startKey: string, endKey: string) {
  const out: string[] = [];
  let k = startKey;
  while (k <= endKey) {
    out.push(k);
    k = addDaysToKey(k, 1);
  }
  return out;
}

/** Monday of the week containing the key. */
export function weekStartKey(key: string) {
  const d = keyToDate(key);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return addDaysToKey(key, -dow);
}

export function formatKey(key: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(keyToDate(key));
}

export function monthKey(key: string) {
  return key.slice(0, 7);
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
