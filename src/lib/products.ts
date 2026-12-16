import type { Prisma } from "@prisma/client";
import { parseDateKey } from "@/lib/dates";
import { detectActives } from "@/lib/skincare";
import type { ProductOutput } from "@/lib/validators/product";

/** Maps validated form/API input onto Prisma columns. Only fields present in `data` are written. */
export function productDataFromInput(data: Partial<ProductOutput>): Prisma.ProductUpdateInput {
  const out: Prisma.ProductUpdateInput = {};
  if (data.name !== undefined) out.name = data.name;
  if (data.brand !== undefined) out.brand = data.brand;
  if (data.category !== undefined) out.category = data.category;
  if (data.timeOfUse !== undefined) out.timeOfUse = data.timeOfUse;
  if (data.notes !== undefined) out.notes = data.notes;
  if (data.imageUrl !== undefined) out.imageUrl = data.imageUrl;
  if (data.isActive !== undefined) out.isActive = data.isActive;
  if (data.ingredients !== undefined) out.ingredients = data.ingredients;
  if (data.paoMonths !== undefined) out.paoMonths = data.paoMonths;
  if (data.openedAt !== undefined) out.openedAt = data.openedAt ? parseDateKey(data.openedAt) : null;
  if (data.expiresAt !== undefined) out.expiresAt = data.expiresAt ? parseDateKey(data.expiresAt) : null;

  if (data.actives !== undefined) {
    out.actives = data.actives;
  } else if (data.ingredients !== undefined) {
    // Ingredients changed but actives weren't chosen explicitly: auto-detect.
    out.actives = detectActives(data.ingredients, data.name);
  }
  return out;
}
