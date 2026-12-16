import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewProductPage() {
  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Add product" />
      <ProductForm />
    </section>
  );
}
