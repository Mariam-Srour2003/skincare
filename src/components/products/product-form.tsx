"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { productSchema } from "@/lib/validators/product";
import { CATEGORY_LABELS, PRODUCT_CATEGORIES, TIME_LABELS, TIME_OF_USE_OPTIONS } from "@/lib/constants";
import { detectGroups, GROUP_LABELS } from "@/lib/ingredients";
import { uploadFile as uploadImage } from "@/lib/upload-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Category = (typeof PRODUCT_CATEGORIES)[number];
type Time = (typeof TIME_OF_USE_OPTIONS)[number];

export type ProductFormValues = {
  name: string;
  brand: string;
  category: Category;
  timeOfUse: Time;
  notes: string;
  imageUrl: string;
  isActive: boolean;
  keyIngredients: string;
  openedAt: string;
  paoMonths: number | string | null;
  price: number | string | null;
  rating: number | null;
  isFavorite: boolean;
  runningLow: boolean;
  recommendation: "RECOMMENDED" | "NOT_RECOMMENDED" | "UNSURE" | "" | null;
  recommendationNote: string;
  frequencyPerWeek: number | string | null;
  asNeeded: boolean;
  amountPerUse: string;
  howToUse: string;
};

const RECOMMENDATION_OPTIONS = [
  { value: "RECOMMENDED", label: "Recommended", tone: "border-sage bg-sage-soft text-sage-strong" },
  { value: "NOT_RECOMMENDED", label: "Not recommended", tone: "border-danger bg-danger-soft text-danger" },
  { value: "UNSURE", label: "Not sure yet", tone: "border-warn bg-warn-soft text-warn" },
] as const;

const PAO_OPTIONS = [3, 6, 9, 12, 18, 24, 36];

export function ProductForm({ initial, productId }: { initial?: Partial<ProductFormValues>; productId?: string }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: initial?.name ?? "",
      brand: initial?.brand ?? "",
      category: initial?.category ?? "CLEANSER",
      timeOfUse: initial?.timeOfUse ?? "BOTH",
      notes: initial?.notes ?? "",
      imageUrl: initial?.imageUrl ?? "",
      isActive: initial?.isActive ?? true,
      keyIngredients: initial?.keyIngredients ?? "",
      openedAt: initial?.openedAt ?? "",
      paoMonths: initial?.paoMonths ?? "",
      price: initial?.price ?? "",
      rating: initial?.rating ?? null,
      isFavorite: initial?.isFavorite ?? false,
      runningLow: initial?.runningLow ?? false,
      recommendation: initial?.recommendation ?? null,
      recommendationNote: initial?.recommendationNote ?? "",
      frequencyPerWeek: initial?.frequencyPerWeek ?? "",
      asNeeded: initial?.asNeeded ?? false,
      amountPerUse: initial?.amountPerUse ?? "",
      howToUse: initial?.howToUse ?? "",
    },
  });
  const errors = form.formState.errors;

  const imageUrl = form.watch("imageUrl");
  const rating = form.watch("rating");
  const name = form.watch("name");
  const category = form.watch("category");
  const keyIngredients = form.watch("keyIngredients");
  const groups = detectGroups({ name, category, keyIngredients });
  const recommendation = form.watch("recommendation");
  const asNeeded = form.watch("asNeeded");
  const frequencyPerWeek = form.watch("frequencyPerWeek");
  const frequencyValue = asNeeded ? "AS_NEEDED" : frequencyPerWeek ? String(frequencyPerWeek) : "";

  const onImage = async (file: File) => {
    setUploading(true);
    try {
      form.setValue("imageUrl", await uploadImage(file), { shouldDirty: true });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await fetch(productId ? `/api/products/${productId}` : "/api/products", {
      method: productId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      toast.error(data.error || "Couldn't save the product");
      return;
    }

    toast.success(productId ? "Product saved" : "Product added");
    router.push(`/products/${data.id ?? productId}`);
    router.refresh();
  });

  return (
    <form className="grid gap-6 lg:grid-cols-[280px_1fr]" onSubmit={onSubmit} noValidate>
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group relative grid aspect-square w-full max-w-[280px] place-items-center overflow-hidden rounded-3xl border border-dashed border-line bg-surface-2 text-muted hover:text-ink"
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="Product" className="absolute inset-0 size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-2 text-sm font-bold">
              <ImagePlus className="size-7" aria-hidden />
              {uploading ? "Uploading…" : "Add a photo"}
            </span>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImage(file);
          }}
        />
        {imageUrl ? (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              Replace
            </Button>
            <Button size="sm" variant="danger-ghost" onClick={() => form.setValue("imageUrl", "", { shouldDirty: true })}>
              <Trash2 aria-hidden /> Remove
            </Button>
          </div>
        ) : null}
      </div>

      <div className="space-y-6">
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Product name" htmlFor="name" error={errors.name?.message}>
              <Input id="name" aria-invalid={Boolean(errors.name)} {...form.register("name")} />
            </Field>
            <Field label="Brand" htmlFor="brand" error={errors.brand?.message}>
              <Input id="brand" aria-invalid={Boolean(errors.brand)} {...form.register("brand")} />
            </Field>
            <Field label="Type" htmlFor="category">
              <Select id="category" {...form.register("category")}>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="When you use it" htmlFor="timeOfUse">
              <Select id="timeOfUse" {...form.register("timeOfUse")}>
                {TIME_OF_USE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {TIME_LABELS[t]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            label="Key ingredients"
            htmlFor="keyIngredients"
            hint="Separate with commas, e.g. adapalene 0.1%, niacinamide. Used to spot clashes in your routines."
          >
            <Textarea id="keyIngredients" rows={2} {...form.register("keyIngredients")} />
          </Field>
          {groups.length > 0 ? (
            <div className="-mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
              Recognised actives:
              {groups.map((g) => (
                <Badge key={g} tone="sage">
                  {GROUP_LABELS[g]}
                </Badge>
              ))}
            </div>
          ) : null}

          <Field label="Notes" htmlFor="notes" hint="How it works for you, how to apply it, anything to remember.">
            <Textarea id="notes" rows={4} {...form.register("notes")} />
          </Field>
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">How to use it</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="How often" htmlFor="frequency">
              <Select
                id="frequency"
                value={frequencyValue}
                onChange={(e) => {
                  const v = e.target.value;
                  form.setValue("asNeeded", v === "AS_NEEDED", { shouldDirty: true });
                  form.setValue("frequencyPerWeek", v === "AS_NEEDED" || v === "" ? "" : Number(v), { shouldDirty: true });
                }}
              >
                <option value="">Not set</option>
                <option value="7">Every day</option>
                {[6, 5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "day" : "days"} a week
                  </option>
                ))}
                <option value="AS_NEEDED">Only when needed</option>
              </Select>
            </Field>
            <Field label="Amount each time" htmlFor="amountPerUse" hint="e.g. pea-sized, 2–3 drops, two finger lengths">
              <Input id="amountPerUse" maxLength={120} {...form.register("amountPerUse")} />
            </Field>
          </div>
          <Field
            label="How to apply"
            htmlFor="howToUse"
            hint="Steps, where on the face, what to avoid, how long to wait before the next product."
          >
            <Textarea id="howToUse" rows={3} {...form.register("howToUse")} />
          </Field>
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Recommendation</h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Recommendation">
            {RECOMMENDATION_OPTIONS.map((opt) => {
              const on = recommendation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => form.setValue("recommendation", on ? null : opt.value, { shouldDirty: true })}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-bold transition-colors",
                    on ? opt.tone : "border-line text-muted hover:text-ink",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <Field
            label="Who recommended it, or why not"
            htmlFor="recommendationNote"
            hint="e.g. Dermatologist, Dec 2026. Or: too harsh with Differin."
          >
            <Textarea id="recommendationNote" rows={2} {...form.register("recommendationNote")} />
          </Field>
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Shelf life and cost</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Opened on" htmlFor="openedAt" error={errors.openedAt?.message}>
              <Input id="openedAt" type="date" {...form.register("openedAt")} />
            </Field>
            <Field label="Use within" htmlFor="paoMonths" hint="The open-jar symbol on the pack, e.g. 12M">
              <Select id="paoMonths" {...form.register("paoMonths")}>
                <option value="">Not set</option>
                {PAO_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} months
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Price" htmlFor="price" error={errors.price?.message}>
              <Input id="price" type="number" inputMode="decimal" min={0} step="0.01" {...form.register("price")} />
            </Field>
          </div>
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <div>
            <p className="mb-2 text-sm font-bold">Your rating</p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} out of 5`}
                  onClick={() => form.setValue("rating", rating === n ? null : n, { shouldDirty: true })}
                  className="rounded-md p-1 text-dawn"
                >
                  <Star className={cn("size-7", rating && n <= rating ? "fill-current" : "text-line")} aria-hidden />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                { key: "isActive", label: "In use", hint: "Inactive products are hidden from routines" },
                { key: "isFavorite", label: "Favorite", hint: "Shown first in your list" },
                { key: "runningLow", label: "Running low", hint: "Adds it to your restock list" },
              ] as const
            ).map((opt) => (
              <label key={opt.key} className="flex cursor-pointer gap-3 rounded-xl border border-line p-3 has-[:checked]:border-sage has-[:checked]:bg-sage-soft/50">
                <input type="checkbox" className="mt-1 size-4 accent-[var(--sage)]" {...form.register(opt.key)} />
                <span>
                  <span className="block text-sm font-bold">{opt.label}</span>
                  <span className="block text-[13px] text-muted">{opt.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting || uploading}>
            {form.formState.isSubmitting ? "Saving…" : productId ? "Save changes" : "Add product"}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
