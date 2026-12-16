import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toDateKey } from "@/lib/dates";
import { parseActives } from "@/lib/skincare";
import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const product = await prisma.product.findFirst({ where: { id: decodeURIComponent(id), userId: user.id } });
  if (!product) notFound();

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Edit product" subtitle={`${product.name} · ${product.brand}`} />
      <ProductForm
        productId={product.id}
        initial={{
          name: product.name,
          brand: product.brand,
          category: product.category,
          timeOfUse: product.timeOfUse,
          notes: product.notes,
          imageUrl: product.imageUrl,
          isActive: product.isActive,
          ingredients: product.ingredients,
          actives: parseActives(product.actives),
          openedAt: product.openedAt ? toDateKey(product.openedAt) : null,
          paoMonths: product.paoMonths,
          expiresAt: product.expiresAt ? toDateKey(product.expiresAt) : null,
        }}
      />
    </section>
  );
}
