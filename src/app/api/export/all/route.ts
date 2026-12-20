import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/** Full JSON backup of the user's products, routines and history. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const userId = auth.user.id;

  const [products, routines, dailyLogs] = await Promise.all([
    prisma.product.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    prisma.routine.findMany({
      where: { userId, archivedAt: null },
      include: { days: true, items: { orderBy: { displayOrder: "asc" } } },
    }),
    prisma.dailyLog.findMany({ where: { userId }, include: { items: true }, orderBy: { date: "asc" } }),
  ]);

  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      user: { name: auth.user.name, email: auth.user.email, timezone: auth.user.timezone },
      products,
      routines,
      dailyLogs,
    },
    null,
    2,
  );

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="skincare-backup.json"',
    },
  });
}
