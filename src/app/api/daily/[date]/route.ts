import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { parseBody, requireUser, resolveDateParam } from "@/lib/api";
import { getDailyLogWithItems, getDayOfWeek } from "@/lib/daily-log";
import { parseDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { journalSchema } from "@/lib/validators/daily";

type Ctx = { params: Promise<{ date: string }> };

export async function GET(_: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const resolved = resolveDateParam((await context.params).date, auth.user, { allowFuture: true });
  if (resolved.response) return resolved.response;

  const log = await getDailyLogWithItems(auth.user.id, resolved.key, resolved.today);
  return NextResponse.json(log);
}

/** Saves the skin journal for a day (note, ratings, sleep, water, concerns). Partial updates allowed. */
export async function PATCH(req: Request, context: Ctx) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const resolved = resolveDateParam((await context.params).date, auth.user);
  if (resolved.response) return resolved.response;

  const { data, response } = await parseBody(req, journalSchema);
  if (response) return response;

  const fields = {
    ...(data.note !== undefined ? { note: data.note?.trim() || null } : {}),
    ...(data.skinRating !== undefined ? { skinRating: data.skinRating } : {}),
    ...(data.mood !== undefined ? { mood: data.mood } : {}),
    ...(data.stress !== undefined ? { stress: data.stress } : {}),
    ...(data.sleepHours !== undefined ? { sleepHours: data.sleepHours } : {}),
    ...(data.waterGlasses !== undefined ? { waterGlasses: data.waterGlasses } : {}),
    ...(data.concerns !== undefined
      ? { concerns: data.concerns?.length ? data.concerns : Prisma.DbNull }
      : {}),
  };

  const date = parseDateKey(resolved.key)!;
  const updated = await prisma.dailyLog.upsert({
    where: { userId_date: { userId: auth.user.id, date } },
    create: { userId: auth.user.id, date, dayOfWeek: getDayOfWeek(resolved.key), ...fields },
    update: fields,
  });

  return NextResponse.json(updated);
}
