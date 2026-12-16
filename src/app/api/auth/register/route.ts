import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSessionToken, hashPassword, setSessionCookie } from "@/lib/auth";
import { parseBody } from "@/lib/api";
import { isValidTimezone } from "@/lib/dates";
import { registerSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const { data, response } = await parseBody(req, registerSchema);
  if (response) return response;

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists. Try signing in." }, { status: 409 });
  }

  try {
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: await hashPassword(data.password),
        timezone: isValidTimezone(data.timezone) ? data.timezone : "UTC",
      },
    });

    await setSessionCookie(await createSessionToken({ sub: user.id, email: user.email }));
    return NextResponse.json({ id: user.id, name: user.name, email: user.email }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists. Try signing in." }, { status: 409 });
    }
    throw error;
  }
}
