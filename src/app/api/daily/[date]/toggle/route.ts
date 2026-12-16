import { NextResponse } from "next/server";
import { parseBody, requireUser, resolveDateParam } from "@/lib/api";
import { ensureDailyLog } from "@/lib/daily-log";
import { prisma } from "@/lib/prisma";
import { toggleDailyItemSchema } from "@/lib/validators/daily";

/** Marks one checklist step done / not done / skipped. Done and skipped are mutually exclusive. */
export async function POST(req: Request, context: { params: Promise<{ date: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const resolved = resolveDateParam((await context.params).date, auth.user);
  if (resolved.response) return resolved.response;

  const { data, response } = await parseBody(req, toggleDailyItemSchema);
  if (response) return response;

  const log = await ensureDailyLog(auth.user.id, resolved.key, resolved.today);

  const patch =
    data.skipped !== undefined
      ? { skipped: data.skipped, ...(data.skipped ? { completed: false, completedAt: null } : {}) }
      : { completed: data.completed!, completedAt: data.completed ? new Date() : null, skipped: false };

  const updated = await prisma.dailyLogItem.updateMany({
    where: { dailyLogId: log.id, productId: data.productId, routinePeriod: data.routinePeriod },
    data: patch,
  });

  if (updated.count === 0) {
    return NextResponse.json(
      { error: "This step is no longer in your routine for that day. Refresh the page." },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true });
}
