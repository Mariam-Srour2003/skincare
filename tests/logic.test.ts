import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dateKeyInTz, parseDateKey, startOfWeekKey, weekdayOfKey, hourInTz, addMonthsToDate, toDateKey } from "../src/lib/dates";
import { currentStreak, longestStreak, dayPercent, rangePercent, computeInsights, type DayStat, type JournalDay } from "../src/lib/stats";
import { checkRoutine, detectActives, effectiveExpiry, expiryStatus } from "../src/lib/skincare";
import { buildReminderCalendar } from "../src/lib/reminders";

const s = (date: string, total: number, done: number, skipped = 0): DayStat => ({ date, total, done, skipped });

test("today in Beirut differs from UTC just after midnight", () => {
  const instant = new Date("2026-12-16T22:30:00Z"); // 00:30 on the 17th in Beirut
  assert.equal(dateKeyInTz(instant, "UTC"), "2026-12-16");
  assert.equal(dateKeyInTz(instant, "Asia/Beirut"), "2026-12-17");
  assert.equal(hourInTz("Asia/Beirut", instant), 0);
  assert.equal(dateKeyInTz(instant, "Not/AZone"), "2026-12-16");
});

test("parseDateKey rejects impossible dates", () => {
  assert.equal(parseDateKey("2026-02-30"), null);
  assert.equal(parseDateKey("2026-13-01"), null);
  assert.equal(parseDateKey("abc"), null);
  assert.ok(parseDateKey("2028-02-29"));
});

test("date arithmetic", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(startOfWeekKey("2026-12-16"), "2026-12-14"); // Wed -> Mon
  assert.equal(startOfWeekKey("2026-12-20"), "2026-12-14"); // Sun -> Mon
  assert.equal(weekdayOfKey("2026-12-16"), "WEDNESDAY");
  assert.equal(toDateKey(addMonthsToDate(parseDateKey("2026-01-31")!, 1)), "2026-02-28");
});

test("streak: unfinished today does not reset it", () => {
  const stats = [s("2026-12-13", 4, 4), s("2026-12-14", 4, 4), s("2026-12-15", 4, 4), s("2026-12-16", 4, 1)];
  assert.equal(currentStreak(stats, "2026-12-16"), 3);
});

test("streak: completed today counts; skipped steps are excused", () => {
  const stats = [s("2026-12-15", 4, 3, 1), s("2026-12-16", 4, 4)];
  assert.equal(currentStreak(stats, "2026-12-16"), 2);
});

test("streak: a missing day breaks it; a day with nothing planned is neutral", () => {
  const gap = [s("2026-12-13", 2, 2), s("2026-12-15", 2, 2)];
  assert.equal(currentStreak(gap, "2026-12-16"), 1);
  const neutral = [s("2026-12-13", 2, 2), s("2026-12-14", 0, 0), s("2026-12-15", 2, 2)];
  assert.equal(currentStreak(neutral, "2026-12-16"), 2);
});

test("longest streak and percentages", () => {
  const stats = [s("2026-12-01", 2, 2), s("2026-12-02", 2, 2), s("2026-12-03", 2, 0), s("2026-12-04", 2, 2)];
  assert.equal(longestStreak(stats), 2);
  assert.equal(dayPercent(s("x", 4, 2, 2)), 100);
  assert.equal(dayPercent(s("x", 0, 0)), null);
  assert.equal(rangePercent([s("a", 4, 2), s("b", 4, 4)]), 75);
});

test("detects actives from ingredient text", () => {
  const found = detectActives("Aqua, Niacinamide, Salicylic Acid, Sodium Hyaluronate", "Clarifying serum");
  assert.deepEqual(found, ["BHA", "NIACINAMIDE", "HYALURONIC_ACID"]);
  assert.deepEqual(detectActives("Differin gel adapalene 0.1%"), ["RETINOID"]);
  assert.deepEqual(detectActives(""), []);
});

test("routine checks flag retinoid + acid and missing sunscreen", () => {
  const night = checkRoutine("NIGHT", [
    { id: "1", name: "Cleanser", category: "CLEANSER", actives: [] },
    { id: "2", name: "Differin", category: "TREATMENT", actives: ["RETINOID"] },
    { id: "3", name: "BHA toner", category: "TONER", actives: ["BHA"] },
  ]);
  assert.ok(night.some((w) => w.level === "warning" && w.message.includes("Retinoids with AHA/BHA")));

  const morning = checkRoutine("MORNING", [
    { id: "1", name: "Cleanser", category: "CLEANSER", actives: [] },
    { id: "4", name: "Glycolic", category: "TONER", actives: ["AHA"] },
  ]);
  assert.ok(morning.some((w) => w.level === "warning" && w.message.includes("No sunscreen")));

  const fine = checkRoutine("MORNING", [
    { id: "1", name: "Cleanser", category: "CLEANSER", actives: [] },
    { id: "5", name: "Moisturizer", category: "MOISTURIZER", actives: [] },
    { id: "6", name: "SPF 50", category: "SUNSCREEN", actives: ["SPF"] },
  ]);
  assert.equal(fine.length, 0);

  const order = checkRoutine("MORNING", [
    { id: "6", name: "SPF 50", category: "SUNSCREEN", actives: ["SPF"] },
    { id: "5", name: "Moisturizer", category: "MOISTURIZER", actives: [] },
  ]);
  assert.ok(order.some((w) => w.message.startsWith("Order:")));
});

test("expiry uses the earlier of printed date and opened + PAO", () => {
  const exp = effectiveExpiry({ openedAt: parseDateKey("2026-01-15"), paoMonths: 6, expiresAt: parseDateKey("2027-01-01") });
  assert.equal(exp, "2026-07-15");
  assert.equal(expiryStatus(exp, "2026-07-01")?.state, "soon");
  assert.equal(expiryStatus(exp, "2026-08-01")?.state, "expired");
  assert.equal(expiryStatus(null, "2026-08-01"), null);
});

test("insights need enough samples", () => {
  const mk = (i: number, skin: number, stress: number): JournalDay => ({
    date: `2026-11-${String(i + 1).padStart(2, "0")}`, skinRating: skin, mood: null, stress, sleepHours: null, waterGlasses: null, concerns: [], completion: null,
  });
  assert.equal(computeInsights([mk(0, 2, 5), mk(1, 4, 1)]).length, 0);
  const days = [mk(0, 2, 5), mk(1, 2, 5), mk(2, 2, 4), mk(3, 4, 1), mk(4, 4, 2), mk(5, 5, 1)];
  const insights = computeInsights(days);
  assert.ok(insights.some((i) => i.title.includes("Stress")));
  assert.ok(insights.some((i) => i.title.includes("improving")));
});

test("reminder calendar has daily alarms in the user's timezone", () => {
  const ics = buildReminderCalendar({ timezone: "Asia/Beirut", morning: "08:00", night: "22:30", appUrl: "http://localhost:3000", startDate: "2026-12-16", stamp: new Date("2026-12-16T00:00:00Z") });
  assert.match(ics, /DTSTART;TZID=Asia\/Beirut:20261216T080000/);
  assert.match(ics, /DTSTART;TZID=Asia\/Beirut:20261216T223000/);
  assert.equal((ics.match(/BEGIN:VALARM/g) ?? []).length, 2);
  assert.ok(ics.includes("\r\n"));
});

import { productPatchSchema, productSchema } from "../src/lib/validators/product";

test("partial product update leaves unsent fields untouched", () => {
  const parsed = productPatchSchema.parse({ isActive: true });
  assert.deepEqual(parsed, { isActive: true });
  const cleared = productPatchSchema.parse({ notes: "", paoMonths: null, imageUrl: "" });
  assert.equal(cleared.notes, null);
  assert.equal(cleared.paoMonths, null);
  assert.equal(cleared.imageUrl, null);
});

test("product validation", () => {
  assert.equal(productSchema.safeParse({ name: "Gel", brand: "B", category: "OTHER", timeOfUse: "BOTH", imageUrl: "javascript:alert(1)" }).success, false);
  assert.equal(productSchema.safeParse({ name: "Gel", brand: "B", category: "OTHER", timeOfUse: "BOTH", openedAt: "2026-05-01", expiresAt: "2026-01-01" }).success, false);
  assert.equal(productSchema.safeParse({ name: "Gel", brand: "B", category: "OTHER", timeOfUse: "BOTH", openedAt: "", expiresAt: "" }).success, true);
});
