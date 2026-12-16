import { NextResponse } from "next/server";
import { ProductCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseBody, requireUser } from "@/lib/api";
import { productSchema } from "@/lib/validators/product";
import { PRODUCT_CATEGORIES } from "@/lib/constants";
import { productDataFromInput } from "@/lib/products";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const categoryParam = searchParams.get("category");
  const category = PRODUCT_CATEGORIES.includes(categoryParam as ProductCategory) ? (categoryParam as ProductCategory) : undefined;
  const active = searchParams.get("active");
  const includeArchived = searchParams.get("archived") === "true";

  const products = await prisma.product.findMany({
    where: {
      userId: auth.user.id,
      ...(includeArchived ? {} : { archivedAt: null }),
      ...(q ? { OR: [{ name: { contains: q } }, { brand: { contains: q } }, { notes: { contains: q } }, { ingredients: { contains: q } }] } : {}),
      ...(category ? { category } : {}),
      ...(active === "true" ? { isActive: true } : active === "false" ? { isActive: false } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { data, response } = await parseBody(req, productSchema);
  if (response) return response;

  const mapped = productDataFromInput({ ...data, ingredients: data.ingredients ?? null });
  const product = await prisma.product.create({
    data: {
      name: data.name,
      brand: data.brand,
      category: data.category,
      timeOfUse: data.timeOfUse,
      notes: data.notes ?? null,
      imageUrl: data.imageUrl ?? null,
      isActive: data.isActive ?? true,
      ingredients: data.ingredients ?? null,
      actives: mapped.actives as string[],
      openedAt: (mapped.openedAt as Date | null | undefined) ?? null,
      expiresAt: (mapped.expiresAt as Date | null | undefined) ?? null,
      paoMonths: data.paoMonths ?? null,
      userId: auth.user.id,
    },
  });

  return NextResponse.json(product, { status: 201 });
}
