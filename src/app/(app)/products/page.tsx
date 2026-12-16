import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { effectiveExpiry, expiryStatus, parseActives } from "@/lib/skincare";
import { ProductGrid } from "@/components/products/product-grid";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";

export default async function ProductsPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const products = await prisma.product.findMany({
    where: { userId: user.id },
    include: { routineItems: { where: { routine: { archivedAt: null } }, select: { routine: { select: { name: true } } } } },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  return (
    <section className="space-y-4">
      <PageHeader
        title="Products"
        subtitle="Everything on your shelf."
        actions={
          <Link href="/products/new">
            <Button>
              <Plus className="mr-1.5 h-4 w-4" /> Add product
            </Button>
          </Link>
        }
      />
      <ProductGrid
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          timeOfUse: p.timeOfUse,
          notes: p.notes,
          imageUrl: p.imageUrl,
          isActive: p.isActive,
          archived: !!p.archivedAt,
          actives: parseActives(p.actives),
          expiry: expiryStatus(effectiveExpiry(p), today),
          routineNames: [...new Set(p.routineItems.map((i) => i.routine.name))],
        }))}
      />
    </section>
  );
}
