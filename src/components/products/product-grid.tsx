"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Droplets, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PRODUCT_CATEGORIES } from "@/lib/constants";
import { ACTIVE_LABELS, CATEGORY_LABELS, TIME_LABELS, type Active, type ExpiryStatus } from "@/lib/skincare";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export type ProductCard = {
  id: string;
  name: string;
  brand: string;
  category: string;
  timeOfUse: string;
  notes: string | null;
  imageUrl: string | null;
  isActive: boolean;
  archived: boolean;
  actives: Active[];
  expiry: ExpiryStatus;
  routineNames: string[];
};

export function ProductGrid({ products }: { products: ProductCard[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState<"active" | "paused" | "archived" | "all">("active");
  const router = useRouter();

  const counts = useMemo(
    () => ({
      active: products.filter((p) => !p.archived && p.isActive).length,
      paused: products.filter((p) => !p.archived && !p.isActive).length,
      archived: products.filter((p) => p.archived).length,
    }),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQ = !q || [p.name, p.brand, p.notes ?? "", ...p.actives.map((a) => ACTIVE_LABELS[a])].some((s) => s.toLowerCase().includes(q));
      const matchesCategory = category === "ALL" || p.category === category;
      const matchesStatus =
        status === "all" ? !p.archived : status === "archived" ? p.archived : status === "active" ? !p.archived && p.isActive : !p.archived && !p.isActive;
      return matchesQ && matchesCategory && matchesStatus;
    });
  }, [products, query, category, status]);

  const remove = async (p: ProductCard) => {
    if (!window.confirm(`Delete “${p.name}”?`)) return;
    const res = await fetch(`/api/products/${encodeURIComponent(p.id)}`, { method: "DELETE" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      toast.error(data.error || "Could not delete product", { duration: 8000 });
      return;
    }
    toast.success(data.archived ? "Product removed. Its past history is kept." : "Product deleted");
    router.refresh();
  };

  const restore = async (p: ProductCard) => {
    const res = await fetch(`/api/products/${encodeURIComponent(p.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    }).catch(() => null);
    if (!res?.ok) return toast.error("Could not restore product");
    toast.success("Product restored");
    router.refresh();
  };

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Droplets className="h-6 w-6" />}
        title="No products yet"
        description="Add the products you use — cleanser, serum, moisturizer, sunscreen. Then put them into routines."
        action={
          <Link href="/products/new">
            <Button>
              <Plus className="mr-1.5 h-4 w-4" /> Add your first product
            </Button>
          </Link>
        }
      />
    );
  }

  const tabs: Array<{ key: "active" | "paused" | "archived"; label: string }> = [
    { key: "active" as const, label: `In use (${counts.active})` },
    { key: "paused" as const, label: `Paused (${counts.paused})` },
    ...(counts.archived ? [{ key: "archived" as const, label: `Removed (${counts.archived})` }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name, brand or ingredient…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 pl-9" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatus(t.key)}
              className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-medium", status === t.key ? "bg-slate-900 text-white dark:bg-sky-600" : "bg-slate-100 text-slate-700")}
            >
              {t.label}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          {["ALL", ...PRODUCT_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm", category === c ? "border-sky-500 bg-sky-50 text-sky-800 dark:text-sky-200" : "border-slate-200 text-slate-600")}
            >
              {c === "ALL" ? "All types" : CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-6 text-center text-sm text-slate-600">No products match these filters.</Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className={cn("flex flex-col gap-3 p-4", (!p.isActive || p.archived) && "opacity-75")}>
              <div className="flex gap-3">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <Droplets className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{p.name}</p>
                  <p className="truncate text-sm text-slate-600">{p.brand}</p>
                  <p className="text-xs text-slate-500">
                    {CATEGORY_LABELS[p.category]} · {TIME_LABELS[p.timeOfUse]}
                  </p>
                </div>
              </div>

              {p.actives.length || p.expiry || !p.isActive ? (
                <div className="flex flex-wrap gap-1.5">
                  {p.expiry?.state === "expired" ? <Badge tone="rose">Expired</Badge> : null}
                  {p.expiry?.state === "soon" ? <Badge tone="amber">Expires in {p.expiry.daysLeft}d</Badge> : null}
                  {!p.isActive && !p.archived ? <Badge>Paused</Badge> : null}
                  {p.actives.map((a) => (
                    <Badge key={a} tone="violet">
                      {ACTIVE_LABELS[a]}
                    </Badge>
                  ))}
                </div>
              ) : null}

              {p.notes ? <p className="line-clamp-2 text-sm text-slate-600">{p.notes}</p> : null}
              {p.routineNames.length ? <p className="text-xs text-slate-500">In: {p.routineNames.join(", ")}</p> : null}

              <div className="mt-auto flex gap-2 pt-1">
                {p.archived ? (
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => restore(p)}>
                    Restore
                  </Button>
                ) : (
                  <>
                    <Link href={`/products/${encodeURIComponent(p.id)}/edit`} className="flex-1">
                      <Button size="sm" variant="secondary" className="w-full">
                        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => remove(p)} aria-label={`Delete ${p.name}`} className="text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
