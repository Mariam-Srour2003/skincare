import { z } from "zod";
import { DAYS_OF_WEEK, ROUTINE_PERIODS } from "@/lib/constants";

export const routineItemSchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1, "Choose a product for every step"),
  displayOrder: z.number().int().min(1),
  instructions: z
    .string()
    .max(500, "Step notes can be at most 500 characters")
    .optional()
    .nullable(),
});

export const routineSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    daysOfWeek: z.array(z.enum(DAYS_OF_WEEK)).default([]),
    period: z.enum(ROUTINE_PERIODS),
    isDefault: z.boolean().optional(),
    items: z.array(routineItemSchema).min(1, "Add at least one step").max(30, "That's a lot of steps — 30 max"),
  })
  .refine((v) => v.isDefault || v.daysOfWeek.length > 0, {
    message: "Pick at least one day, or make it your everyday (default) routine",
    path: ["daysOfWeek"],
  });

export const reorderRoutineItemsSchema = z.object({
  itemIds: z.array(z.string()).min(1),
});
