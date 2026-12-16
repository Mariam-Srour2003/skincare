import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseBody, requireUser } from "@/lib/api";
import { settingsSchema } from "@/lib/validators/settings";

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { data, response } = await parseBody(req, settingsSchema);
  if (response) return response;

  const user = await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
      ...(data.morningReminder !== undefined ? { morningReminder: data.morningReminder } : {}),
      ...(data.nightReminder !== undefined ? { nightReminder: data.nightReminder } : {}),
    },
    select: { name: true, timezone: true, morningReminder: true, nightReminder: true },
  });

  return NextResponse.json(user);
}
