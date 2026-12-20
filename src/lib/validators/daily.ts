import { z } from "zod";
import { ROUTINE_PERIODS } from "@/lib/constants";

export const toggleDailyItemSchema = z.object({
  productId: z.string().min(1),
  routinePeriod: z.enum(ROUTINE_PERIODS),
  completed: z.boolean(),
});

export const bulkToggleSchema = z.object({
  routinePeriod: z.enum(ROUTINE_PERIODS),
  completed: z.boolean(),
});

const scale = z.number().int().min(1).max(5).nullable().optional();

/** Everything on a day that isn't a routine step: journal note and skin check-in. */
export const dailyEntrySchema = z.object({
  note: z.string().max(2000).optional().nullable(),
  skinRating: scale,
  stressLevel: scale,
  sleepHours: z.number().min(0).max(24).nullable().optional(),
  waterGlasses: z.number().int().min(0).max(30).nullable().optional(),
  concerns: z.array(z.string().max(30)).max(12).optional(),
  photoUrl: z.string().max(300).nullable().optional(),
});

/** Kept for backwards compatibility with older clients. */
export const dailyNoteSchema = dailyEntrySchema;
