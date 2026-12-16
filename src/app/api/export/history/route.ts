import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { parseConcerns } from "@/lib/skincare";

function csv(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "";
  const s = String(value);
  // Quote everything; also neutralise spreadsheet formula injection (=, +, -, @ at start).
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** CSV with one row per checklist step, plus the day's journal columns. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const logs = await prisma.dailyLog.findMany({
    where: { userId: auth.user.id },
    include: { items: { include: { product: true }, orderBy: [{ routinePeriod: "asc" }, { plannedOrder: "asc" }] } },
    orderBy: { date: "desc" },
  });

  const header = [
    "date", "period", "step", "product", "brand", "status", "routine", "step_note",
    "skin_rating", "mood", "stress", "sleep_hours", "water_glasses", "concerns", "day_note",
  ];

  const rows = logs.flatMap((log) => {
    const journal = [
      log.skinRating, log.mood, log.stress, log.sleepHours, log.waterGlasses,
      parseConcerns(log.concerns).join("; "), log.note,
    ].map(csv);
    if (log.items.length === 0) {
      return [[csv(toDateKey(log.date)), "", "", "", "", "", "", "", ...journal].join(",")];
    }
    return log.items.map((item) =>
      [
        csv(toDateKey(log.date)),
        csv(item.routinePeriod),
        csv(item.plannedOrder),
        csv(item.product.name),
        csv(item.product.brand),
        csv(item.completed ? "done" : item.skipped ? "skipped" : "missed"),
        csv(item.routineName),
        csv(item.plannedNote),
        ...journal,
      ].join(","),
    );
  });

  // BOM so Excel opens UTF-8 (Arabic product names, accents) correctly.
  return new NextResponse("﻿" + [header.join(","), ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="skincare-history-${toDateKey(new Date())}.csv"`,
    },
  });
}
