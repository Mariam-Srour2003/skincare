import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Add a product" description="Only the name, brand and type are needed. You can fill in the rest later." />
      <ProductForm />
    </div>
  );
}
