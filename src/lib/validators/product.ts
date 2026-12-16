import { z } from "zod";
import { PRODUCT_CATEGORIES, TIME_OF_USE_OPTIONS } from "@/lib/constants";
import { ACTIVES } from "@/lib/skincare";

const dateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    // undefined stays undefined (field not sent = leave it alone on PATCH); "" -> null clears it.
    .transform((v) => (v === undefined ? undefined : v && v.trim() ? v.trim() : null));

export const productBaseSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
    brand: z.string().trim().min(1, "Brand is required").max(120),
    category: z.enum(PRODUCT_CATEGORIES),
    timeOfUse: z.enum(TIME_OF_USE_OPTIONS),
    notes: optionalText(3000),
    imageUrl: z
      .string()
      .max(300)
      .refine((v) => v === "" || v.startsWith("/uploads/") || /^https?:\/\//.test(v), "Invalid image URL")
      .nullable()
      .optional()
      .transform((v) => (v === undefined ? undefined : v ? v : null)),
    isActive: z.boolean().optional(),
    ingredients: optionalText(10000),
    actives: z.array(z.enum(ACTIVES)).max(ACTIVES.length).optional(),
    openedAt: dateKey,
    paoMonths: z
      .union([z.number().int().min(1).max(120), z.nan(), z.null()])
      .optional()
      .transform((v) => (v === undefined ? undefined : typeof v === "number" && !Number.isNaN(v) ? v : null)),
    expiresAt: dateKey,
});

const datesInOrder = (v: { openedAt?: string | null; expiresAt?: string | null }) =>
  !v.openedAt || !v.expiresAt || v.openedAt <= v.expiresAt;
const datesMessage = { message: "Expiry date can't be before the opened date", path: ["expiresAt"] };

export const productSchema = productBaseSchema.refine(datesInOrder, datesMessage);
export const productPatchSchema = productBaseSchema.partial().refine(datesInOrder, datesMessage);

export type ProductInput = z.input<typeof productSchema>;
export type ProductOutput = z.output<typeof productSchema>;
