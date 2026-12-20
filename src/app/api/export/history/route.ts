import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { keyFromDate } from "@/lib/dates";

function csv(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "";
  return `"${String(value).replace(/"/g, '""')}"`;
}

/** One row per planned step, with that day's journal fields repeated on each row. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const logs = await prisma.dailyLog.findMany({
    where: { userId: auth.user.id },
    include: { items: { include: { product: true }, orderBy: [{ routinePeriod: "asc" }, { plannedOrder: "asc" }] } },
    orderBy: { date: "desc" },
  });

  const header = [
    "date",
    "period",
    "step",
    "product",
    "brand",
    "completed",
    "routineName",
    "stepNote",
    "skinRating",
    "stressLevel",
    "sleepHours",
    "waterGlasses",
    "concerns",
    "journal",
  ];

  const rows = logs.flatMap((log) => {
    const day = [log.skinRating, log.stressLevel, log.sleepHours, log.waterGlasses, log.concerns, log.note].map(csv);
    if (log.items.length === 0) {
      return [[keyFromDate(log.date), "", "", "", "", "", "", "", ...day].join(",")];
    }
    return log.items.map((item) =>
      [
        keyFromDate(log.date),
        item.routinePeriod,
        item.plannedOrder,
        csv(item.product.name),
        csv(item.product.brand),
        item.completed ? "yes" : "no",
        csv(item.routineName),
        csv(item.plannedNote),
        ...day,
      ].join(","),
    );
  });

  return new NextResponse([header.join(","), ...rows].join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="skincare-history.csv"',
    },
  });
}
