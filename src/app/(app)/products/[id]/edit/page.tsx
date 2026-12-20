import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/ui/page-header";
import { keyFromDate } from "@/lib/dates";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const product = await prisma.product.findFirst({ where: { id: decodeURIComponent(id), userId: user.id } });
  if (!product) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title="Edit product" description={`${product.name}, ${product.brand}`} />
      <ProductForm
        productId={product.id}
        initial={{
          name: product.name,
          brand: product.brand,
          category: product.category,
          timeOfUse: product.timeOfUse,
          notes: product.notes ?? "",
          imageUrl: product.imageUrl ?? "",
          isActive: product.isActive,
          keyIngredients: product.keyIngredients ?? "",
          openedAt: product.openedAt ? keyFromDate(product.openedAt) : "",
          paoMonths: product.paoMonths ?? "",
          price: product.price ?? "",
          rating: product.rating,
          isFavorite: product.isFavorite,
          runningLow: product.runningLow,
          recommendation: product.recommendation,
          recommendationNote: product.recommendationNote ?? "",
          frequencyPerWeek: product.frequencyPerWeek ?? "",
          asNeeded: product.asNeeded,
          amountPerUse: product.amountPerUse ?? "",
          howToUse: product.howToUse ?? "",
        }}
      />
    </div>
  );
}
