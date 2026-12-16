import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { parseBody, requireUser } from "@/lib/api";
import { changePasswordSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { data, response } = await parseBody(req, changePasswordSchema);
  if (response) return response;

  const user = await prisma.user.findUniqueOrThrow({ where: { id: auth.user.id } });
  if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(data.newPassword) } });
  return NextResponse.json({ ok: true });
}
