import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth";
import { parseBody } from "@/lib/api";
import { isValidTimezone } from "@/lib/dates";
import { loginSchema } from "@/lib/validators/auth";

const schema = loginSchema.extend({ timezone: z.string().max(64).optional() });

export async function POST(req: Request) {
  const { data, response } = await parseBody(req, schema);
  if (response) return response;

  const user = await prisma.user.findUnique({ where: { email: data.email } });
  // Same message for unknown email and wrong password, so accounts can't be enumerated.
  const ok = user ? await verifyPassword(data.password, user.passwordHash) : false;
  if (!user || !ok) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  // First login on an account created before timezones existed: adopt the browser's timezone.
  if (user.timezone === "UTC" && isValidTimezone(data.timezone) && data.timezone !== "UTC") {
    await prisma.user.update({ where: { id: user.id }, data: { timezone: data.timezone } });
  }

  await setSessionCookie(await createSessionToken({ sub: user.id, email: user.email }));
  return NextResponse.json({ id: user.id, name: user.name, email: user.email });
}
