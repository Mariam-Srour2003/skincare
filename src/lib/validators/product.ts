import { z } from "zod";
import { PRODUCT_CATEGORIES, TIME_OF_USE_OPTIONS } from "@/lib/constants";

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess((v) => (v === "" || v === undefined || v === null || Number.isNaN(v) ? null : Number(v)), schema.nullable());

export const productSchema = z.object({
  name: z.string().min(2, "Name needs at least 2 characters").max(120),
  brand: z.string().min(1, "Add the brand").max(120),
  category: z.enum(PRODUCT_CATEGORIES),
  timeOfUse: z.enum(TIME_OF_USE_OPTIONS),
  notes: z.string().max(3000).optional().nullable(),
  imageUrl: z.string().max(300).optional().nullable(),
  isActive: z.boolean().optional(),
  keyIngredients: z.string().max(2000).optional().nullable(),
  openedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
    .optional()
    .nullable()
    .or(z.literal("")),
  paoMonths: optionalNumber(z.number().int().min(1).max(60)).optional(),
  price: optionalNumber(z.number().min(0).max(100000)).optional(),
  rating: optionalNumber(z.number().int().min(1).max(5)).optional(),
  isFavorite: z.boolean().optional(),
  runningLow: z.boolean().optional(),
  recommendation: z
    .enum(["RECOMMENDED", "NOT_RECOMMENDED", "UNSURE"])
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  recommendationNote: z.string().max(2000).optional().nullable(),
  frequencyPerWeek: optionalNumber(z.number().int().min(1).max(7)).optional(),
  asNeeded: z.boolean().optional(),
  amountPerUse: z.string().max(120).optional().nullable(),
  howToUse: z.string().max(3000).optional().nullable(),
});

export type ProductInput = z.infer<typeof productSchema>;

/** Turn validated input into Prisma data (dates, empty strings → null). */
export function toProductData(input: Partial<ProductInput>) {
  const data: Record<string, unknown> = { ...input };
  if ("openedAt" in input) data.openedAt = input.openedAt ? new Date(`${input.openedAt}T00:00:00.000Z`) : null;
  if ("notes" in input) data.notes = input.notes || null;
  if ("imageUrl" in input) data.imageUrl = input.imageUrl || null;
  if ("keyIngredients" in input) data.keyIngredients = input.keyIngredients?.trim() || null;
  if ("recommendationNote" in input) data.recommendationNote = input.recommendationNote?.trim() || null;
  if ("amountPerUse" in input) data.amountPerUse = input.amountPerUse?.trim() || null;
  if ("howToUse" in input) data.howToUse = input.howToUse?.trim() || null;
  if (input.asNeeded) data.frequencyPerWeek = null;
  return data;
}
