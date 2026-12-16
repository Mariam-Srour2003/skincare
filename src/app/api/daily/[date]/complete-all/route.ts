import { NextResponse } from "next/server";
import { parseBody, requireUser, resolveDateParam } from "@/lib/api";
import { ensureDailyLog } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { bulkCompleteSchema } from "@/lib/validators/daily";

/** Ticks (or un-ticks) every non-skipped step of the morning or night routine at once. */
export async function POST(req: Request, context: { params: Promise<{ date: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const resolved = resolveDateParam((await context.params).date, auth.user);
  if (resolved.response) return resolved.response;

  const { data, response } = await parseBody(req, bulkCompleteSchema);
  if (response) return response;

  const log = await ensureDailyLog(auth.user.id, resolved.key, resolved.today);
  const updated = await prisma.dailyLogItem.updateMany({
    where: { dailyLogId: log.id, routinePeriod: data.routinePeriod, skipped: false },
    data: { completed: data.completed, completedAt: data.completed ? new Date() : null },
  });

  return NextResponse.json({ ok: true, count: updated.count });
}
