import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/api";
import { getDailyLogWithItems, getDayOfWeek } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { dailyEntrySchema } from "@/lib/validators/daily";
import { isDateKey, keyToDate, todayKey } from "@/lib/dates";
import { CONCERN_OPTIONS } from "@/lib/constants";

export async function GET(_: Request, context: { params: Promise<{ date: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { date } = await context.params;
  if (!isDateKey(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const log = await getDailyLogWithItems(auth.user.id, keyToDate(date), { todayKey: todayKey(auth.user.timezone) });
  return NextResponse.json(log);
}

export async function PATCH(req: Request, context: { params: Promise<{ date: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { date } = await context.params;
  if (!isDateKey(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  if (date > todayKey(auth.user.timezone)) {
    return NextResponse.json({ error: "You can't add a journal entry for a future day" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = dailyEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid entry" }, { status: 400 });
  }

  const data: Prisma.DailyLogUpdateInput = {};
  const v = parsed.data;
  if (v.note !== undefined) data.note = v.note?.trim() || null;
  if (v.skinRating !== undefined) data.skinRating = v.skinRating;
  if (v.stressLevel !== undefined) data.stressLevel = v.stressLevel;
  if (v.sleepHours !== undefined) data.sleepHours = v.sleepHours;
  if (v.waterGlasses !== undefined) data.waterGlasses = v.waterGlasses;
  if (v.photoUrl !== undefined) data.photoUrl = v.photoUrl || null;
  if (v.concerns !== undefined) {
    const allowed = new Set<string>(CONCERN_OPTIONS.map((c) => c.value));
    const clean = v.concerns.filter((c) => allowed.has(c));
    data.concerns = clean.length ? clean.join(",") : null;
  }

  const parsedDate = keyToDate(date);
  const updated = await prisma.dailyLog.upsert({
    where: { userId_date: { userId: auth.user.id, date: parsedDate } },
    create: {
      note: data.note as string | null | undefined,
      skinRating: data.skinRating as number | null | undefined,
      stressLevel: data.stressLevel as number | null | undefined,
      sleepHours: data.sleepHours as number | null | undefined,
      waterGlasses: data.waterGlasses as number | null | undefined,
      concerns: data.concerns as string | null | undefined,
      photoUrl: data.photoUrl as string | null | undefined,
      userId: auth.user.id,
      date: parsedDate,
      dayOfWeek: getDayOfWeek(parsedDate),
    },
    update: data,
  });

  return NextResponse.json(updated);
}
