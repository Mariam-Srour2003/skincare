"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Droplet, LayoutGrid, Plus, Rows3, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_LABELS, PRODUCT_CATEGORIES, RECOMMENDATION_LABELS, TIME_LABELS, describeFrequency } from "@/lib/constants";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export type ProductListItem = {
  id: string;
  name: string;
  brand: string;
  category: string;
  timeOfUse: string;
  notes: string | null;
  imageUrl: string | null;
  isActive: boolean;
  isFavorite: boolean;
  runningLow: boolean;
  rating: number | null;
  recommendation: string | null;
  frequencyPerWeek: number | null;
  asNeeded: boolean;
  amountPerUse: string | null;
  expiry: { status: "expired" | "soon" | "ok"; daysLeft: number; expiresKey: string } | null;
};

const VIEWS = [
  { value: "active", label: "In use" },
  { value: "all", label: "All" },
  { value: "favorites", label: "Favorites" },
  { value: "attention", label: "Restock & expiring" },
  { value: "not-recommended", label: "Not recommended" },
  { value: "inactive", label: "Not in use" },
] as const;

function recTone(r: string | null) {
  return r === "RECOMMENDED" ? "sage" : r === "NOT_RECOMMENDED" ? "danger" : "warn";
}

function StatusBadges({ product }: { product: ProductListItem }) {
  return (
    <>
      {product.recommendation ? <Badge tone={recTone(product.recommendation)}>{RECOMMENDATION_LABELS[product.recommendation]}</Badge> : null}
      {product.expiry?.status === "expired" ? <Badge tone="danger">Expired</Badge> : null}
      {product.expiry?.status === "soon" ? <Badge tone="warn">Expires in {product.expiry.daysLeft}d</Badge> : null}
      {product.runningLow ? <Badge tone="warn">Running low</Badge> : null}
      {!product.isActive ? <Badge>Not in use</Badge> : null}
    </>
  );
}

export function ProductGrid({ initialProducts }: { initialProducts: ProductListItem[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [view, setView] = useState<string>(params.get("view") ?? "active");
  const [layout, setLayout] = useState<"grid" | "table">("grid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => {
        if (q && ![p.name, p.brand, p.notes ?? ""].some((s) => s.toLowerCase().includes(q))) return false;
        if (category !== "ALL" && p.category !== category) return false;
        switch (view) {
          case "active":
            return p.isActive;
          case "inactive":
            return !p.isActive;
          case "favorites":
            return p.isFavorite;
          case "attention":
            return p.runningLow || (p.expiry && p.expiry.status !== "ok");
          case "not-recommended":
            return p.recommendation === "NOT_RECOMMENDED";
          default:
            return true;
        }
      })
      .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  }, [products, query, category, view]);

  const toggleFavorite = async (p: ProductListItem) => {
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, isFavorite: !x.isFavorite } : x)));
    const res = await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !p.isFavorite }),
    });
    if (!res.ok) {
      toast.error("Couldn't update favorite");
      setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, isFavorite: p.isFavorite } : x)));
    } else router.refresh();
  };

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Droplet />}
        title="No products yet"
        action={
          <Link href="/products/new" className={buttonVariants()}>
            <Plus aria-hidden /> Add your first product
          </Link>
        }
      >
        Add what&apos;s on your shelf: cleanser, serums, moisturizer, sunscreen, treatments.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter products">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            role="tab"
            aria-selected={view === v.value}
            onClick={() => setView(v.value)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
              view === v.value ? "border-ink bg-ink text-paper" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            aria-label="Search products"
            placeholder="Search by name, brand or notes"
            className="pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="w-44">
          <Select aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="ALL">All types</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div className="inline-flex rounded-xl border border-line bg-surface p-0.5" role="radiogroup" aria-label="Layout">
          {(
            [
              { v: "grid", icon: LayoutGrid, label: "Cards" },
              { v: "table", icon: Rows3, label: "Table" },
            ] as const
          ).map(({ v, icon: Icon, label }) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={layout === v}
              title={label}
              onClick={() => setLayout(v)}
              className={cn("grid size-10 place-items-center rounded-[10px]", layout === v ? "bg-surface-2 text-ink" : "text-muted")}
            >
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Nothing matches">Try another filter or search.</EmptyState>
      ) : layout === "grid" ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <li key={p.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
              <Link href={`/products/${p.id}`} className="flex flex-1 flex-col">
                <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-surface-2">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt="" className={cn("absolute inset-0 size-full object-cover", !p.isActive && "opacity-60 grayscale")} loading="lazy" />
                  ) : (
                    <div className="grid size-full place-items-center text-muted">
                      <Droplet className="size-8" aria-hidden />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div>
                    <p className="text-[13px] text-muted">{p.brand}</p>
                    <h3 className="font-display text-lg font-bold leading-snug">{p.name}</h3>
                  </div>
                  <p className="text-[13px] text-muted">
                    {[CATEGORY_LABELS[p.category], TIME_LABELS[p.timeOfUse], describeFrequency(p), p.amountPerUse]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                    <StatusBadges product={p} />
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFavorite(p)}
                aria-pressed={p.isFavorite}
                className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-surface/90 text-dawn backdrop-blur"
              >
                <Star className={cn("size-4", p.isFavorite ? "fill-current" : "text-muted")} aria-hidden />
                <span className="sr-only">{p.isFavorite ? "Remove from favorites" : "Add to favorites"}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                <th className="px-4 py-3 font-bold">Product</th>
                <th className="px-3 py-3 font-bold">Type</th>
                <th className="px-3 py-3 font-bold">When</th>
                <th className="px-3 py-3 font-bold">How often</th>
                <th className="px-3 py-3 font-bold">Amount</th>
                <th className="px-3 py-3 font-bold">Rating</th>
                <th className="px-3 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-surface-2/60">
                  <td className="px-4 py-3">
                    <Link href={`/products/${p.id}`} className="flex items-center gap-3">
                      <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt="" className="size-full object-cover" />
                        ) : null}
                      </span>
                      <span>
                        <span className="block font-bold">
                          {p.isFavorite ? <Star className="mr-1 inline size-3.5 fill-dawn text-dawn" aria-label="Favorite" /> : null}
                          {p.name}
                        </span>
                        <span className="block text-[13px] text-muted">{p.brand}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">{CATEGORY_LABELS[p.category]}</td>
                  <td className="px-3 py-3">{TIME_LABELS[p.timeOfUse]}</td>
                  <td className="px-3 py-3">{describeFrequency(p) ?? <span className="text-muted">–</span>}</td>
                  <td className="px-3 py-3">{p.amountPerUse ?? <span className="text-muted">–</span>}</td>
                  <td className="px-3 py-3">{p.rating ? `${p.rating}/5` : <span className="text-muted">–</span>}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      <StatusBadges product={p} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
