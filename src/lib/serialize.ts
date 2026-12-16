import type { DailyLogWithItems } from "@/lib/daily-log";
import type { ChecklistItem } from "@/components/dashboard/today-checklist";
import type { JournalValues } from "@/components/journal/journal-form";
import { parseConcerns } from "@/lib/skincare";

export function toChecklistItems(log: DailyLogWithItems): ChecklistItem[] {
  return log.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    completed: i.completed,
    skipped: i.skipped,
    routinePeriod: i.routinePeriod,
    routineName: i.routineName,
    plannedOrder: i.plannedOrder,
    plannedNote: i.plannedNote,
    product: { name: i.product.name, brand: i.product.brand, imageUrl: i.product.imageUrl },
  }));
}

export function toJournalValues(log: {
  note: string | null;
  skinRating: number | null;
  mood: number | null;
  stress: number | null;
  sleepHours: number | null;
  waterGlasses: number | null;
  concerns: unknown;
}): JournalValues {
  return {
    note: log.note,
    skinRating: log.skinRating,
    mood: log.mood,
    stress: log.stress,
    sleepHours: log.sleepHours,
    waterGlasses: log.waterGlasses,
    concerns: parseConcerns(log.concerns),
  };
}
