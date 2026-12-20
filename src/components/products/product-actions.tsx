"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Flags = { isFavorite: boolean; runningLow: boolean; isActive: boolean };

export function ProductActions({ id, initial }: { id: string; initial: Flags }) {
  const router = useRouter();
  const [flags, setFlags] = useState(initial);

  const patch = async (key: keyof Flags) => {
    const next = { ...flags, [key]: !flags[key] };
    setFlags(next);
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: next[key] }),
    });
    if (!res.ok) {
      setFlags(flags);
      toast.error("Couldn't save that change");
      return;
    }
    router.refresh();
  };

  const remove = async () => {
    if (!window.confirm("Delete this product? This can't be undone.")) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Couldn't delete the product");
      return;
    }
    toast.success("Product deleted");
    router.push("/products");
    router.refresh();
  };

  const chip = (on: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
      on ? "border-sage bg-sage-soft text-sage-strong" : "border-line text-muted hover:text-ink",
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={flags.isFavorite} onClick={() => patch("isFavorite")} className={chip(flags.isFavorite)}>
          <Star className={cn("size-4", flags.isFavorite && "fill-current")} aria-hidden /> Favorite
        </button>
        <button type="button" aria-pressed={flags.isActive} onClick={() => patch("isActive")} className={chip(flags.isActive)}>
          In use
        </button>
        <button type="button" aria-pressed={flags.runningLow} onClick={() => patch("runningLow")} className={chip(flags.runningLow)}>
          Running low
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/products/${id}/edit`} className={buttonVariants({ variant: "outline" })}>
          <Pencil aria-hidden /> Edit
        </Link>
        <Button variant="danger-ghost" onClick={remove}>
          <Trash2 aria-hidden /> Delete
        </Button>
      </div>
    </div>
  );
}
