import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { ensureDailyLog } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { bulkToggleSchema, toggleDailyItemSchema } from "@/lib/validators/daily";
import { isDateKey, keyToDate, todayKey } from "@/lib/dates";

/**
 * Toggle one step: { productId, routinePeriod, completed }
 * Toggle a whole period: { routinePeriod, completed }
 */
export async function POST(req: Request, context: { params: Promise<{ date: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { date } = await context.params;
  if (!isDateKey(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const today = todayKey(auth.user.timezone);
  if (date > today) {
    return NextResponse.json({ error: "You can't check off steps for a future day" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const single = toggleDailyItemSchema.safeParse(body);
  const bulk = single.success ? null : bulkToggleSchema.safeParse(body);
  if (!single.success && !bulk?.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const log = await ensureDailyLog(auth.user.id, keyToDate(date), { todayKey: today });
  const completed = single.success ? single.data.completed : bulk!.data!.completed;

  const updated = await prisma.dailyLogItem.updateMany({
    where: {
      dailyLogId: log.id,
      ...(single.success
        ? { productId: single.data.productId, routinePeriod: single.data.routinePeriod }
        : { routinePeriod: bulk!.data!.routinePeriod, completed: !completed }),
    },
    data: {
      completed,
      completedAt: completed ? new Date() : null,
    },
  });

  return NextResponse.json({ ok: true, count: updated.count });
}
