import { prisma } from "@/lib/prisma";

/** Current everyday routine names per period, optionally ignoring one routine. */
export async function getDefaultNames(userId: string, exceptId?: string) {
  const defaults = await prisma.routine.findMany({
    where: { userId, archivedAt: null, isDefault: true, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { name: true, period: true },
    orderBy: { createdAt: "desc" },
  });
  const out: Partial<Record<"MORNING" | "NIGHT", string>> = {};
  for (const d of defaults) out[d.period] ??= d.name;
  return out;
}
