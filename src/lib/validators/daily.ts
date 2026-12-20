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
});

/** Kept for backwards compatibility with older clients. */
export const dailyNoteSchema = dailyEntrySchema;

export const MEDIA_AREAS = ["Full face", "Forehead", "Left cheek", "Right cheek", "Chin", "Nose", "Neck"] as const;

export const mediaSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  kind: z.enum(["PHOTO", "VIDEO"]),
  url: z.string().regex(/^\/uploads\/[\w-]+\.[a-z0-9]+$/, "Upload the file first"),
  caption: z.string().max(180).optional().nullable(),
  area: z.enum(MEDIA_AREAS).optional().nullable(),
});

export const mediaUpdateSchema = mediaSchema.pick({ caption: true, area: true }).extend({
  date: mediaSchema.shape.date.optional(),
});

export const productNoteSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  body: z.string().trim().min(1, "Write a note").max(2000),
});
