import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { expiryInfo } from "@/lib/ingredients";
import { ProductGrid } from "@/components/products/product-grid";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const products = await prisma.product.findMany({
    where: { userId: user.id },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  const items = products.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    timeOfUse: p.timeOfUse,
    notes: p.notes,
    imageUrl: p.imageUrl,
    isActive: p.isActive,
    isFavorite: p.isFavorite,
    runningLow: p.runningLow,
    rating: p.rating,
    recommendation: p.recommendation,
    frequencyPerWeek: p.frequencyPerWeek,
    asNeeded: p.asNeeded,
    amountPerUse: p.amountPerUse,
    expiry: expiryInfo(p.openedAt, p.paoMonths, today),
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Products"
        description={`${products.filter((p) => p.isActive).length} in use, ${products.length} in total`}
        actions={
          <Link href="/products/new" className={buttonVariants()}>
            <Plus aria-hidden /> Add product
          </Link>
        }
      />
      <Suspense>
        <ProductGrid initialProducts={items} />
      </Suspense>
    </div>
  );
}
