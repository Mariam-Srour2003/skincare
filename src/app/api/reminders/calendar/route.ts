import { NextResponse } from "next/server";
import { badRequest, requireUser, userToday } from "@/lib/api";
import { buildReminderCalendar } from "@/lib/reminders";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { morningReminder, nightReminder, timezone } = auth.user;
  if (!morningReminder && !nightReminder) {
    return badRequest("Set a morning or night reminder time first.");
  }

  const ics = buildReminderCalendar({
    timezone,
    morning: morningReminder,
    night: nightReminder,
    appUrl: process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin,
    startDate: userToday(auth.user),
  });

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="skincare-reminders.ics"',
    },
  });
}
