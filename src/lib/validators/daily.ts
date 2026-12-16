import { z } from "zod";
import { ROUTINE_PERIODS } from "@/lib/constants";
import { CONCERNS } from "@/lib/skincare";

export const toggleDailyItemSchema = z
  .object({
    productId: z.string().min(1),
    routinePeriod: z.enum(ROUTINE_PERIODS),
    completed: z.boolean().optional(),
    skipped: z.boolean().optional(),
  })
  .refine((v) => v.completed !== undefined || v.skipped !== undefined, "Nothing to update");

export const bulkCompleteSchema = z.object({
  routinePeriod: z.enum(ROUTINE_PERIODS),
  completed: z.boolean(),
});

const scale = z.number().int().min(1).max(5).nullable().optional();

export const journalSchema = z.object({
  note: z.string().max(2000, "Notes can be at most 2000 characters").nullable().optional(),
  skinRating: scale,
  mood: scale,
  stress: scale,
  sleepHours: z.number().min(0).max(24).nullable().optional(),
  waterGlasses: z.number().int().min(0).max(30).nullable().optional(),
  concerns: z.array(z.enum(CONCERNS)).nullable().optional(),
});

/** @deprecated kept for older clients; use journalSchema */
export const dailyNoteSchema = journalSchema;
