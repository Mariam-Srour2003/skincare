"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ImagePlus, Loader2, Wand2 } from "lucide-react";
import { productSchema } from "@/lib/validators/product";
import { PRODUCT_CATEGORIES, TIME_OF_USE_OPTIONS } from "@/lib/constants";
import { ACTIVE_LABELS, ACTIVES, CATEGORY_LABELS, TIME_LABELS, detectActives, effectiveExpiry, type Active } from "@/lib/skincare";
import { parseDateKey, formatDateKeyLong } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type FormIn = z.input<typeof productSchema>;
type FormOut = z.output<typeof productSchema>;

export type ProductFormInitial = {
  name: string;
  brand: string;
  category: FormIn["category"];
  timeOfUse: FormIn["timeOfUse"];
  notes: string | null;
  imageUrl: string | null;
  isActive: boolean;
  ingredients: string | null;
  actives: Active[];
  openedAt: string | null;
  paoMonths: number | null;
  expiresAt: string | null;
};

const PAO_OPTIONS = [3, 6, 9, 12, 18, 24, 36];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-sky-500 bg-sky-50 font-medium text-sky-800 dark:text-sky-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
      )}
    >
      {children}
    </button>
  );
}

export function ProductForm({ initial, productId }: { initial?: ProductFormInitial; productId?: string }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: initial?.name ?? "",
      brand: initial?.brand ?? "",
      category: initial?.category ?? "CLEANSER",
      timeOfUse: initial?.timeOfUse ?? "BOTH",
      notes: initial?.notes ?? "",
      imageUrl: initial?.imageUrl ?? "",
      isActive: initial?.isActive ?? true,
      ingredients: initial?.ingredients ?? "",
      actives: initial?.actives ?? [],
      openedAt: initial?.openedAt ?? "",
      paoMonths: initial?.paoMonths ?? null,
      expiresAt: initial?.expiresAt ?? "",
    },
  });

  const [imageUrl, category, timeOfUse, actives, openedAt, paoMonths, expiresAt, name, ingredients] = useWatch({
    control: form.control,
    name: ["imageUrl", "category", "timeOfUse", "actives", "openedAt", "paoMonths", "expiresAt", "name", "ingredients"],
  });
  const selectedActives = (actives ?? []) as Active[];
  const errors = form.formState.errors;

  const toggleActive = (a: Active) =>
    form.setValue("actives", selectedActives.includes(a) ? selectedActives.filter((x) => x !== a) : [...selectedActives, a], { shouldDirty: true });

  const detect = () => {
    const found = detectActives(ingredients, name);
    if (!found.length) {
      toast.info("No known actives found. You can pick them manually.");
      return;
    }
    const merged = [...new Set([...selectedActives, ...found])];
    form.setValue("actives", merged, { shouldDirty: true });
    toast.success(`Found: ${found.map((a) => ACTIVE_LABELS[a]).join(", ")}`);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      form.setValue("imageUrl", data.url, { shouldDirty: true, shouldValidate: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = form.handleSubmit(
    async (values) => {
      // If the user typed ingredients but never picked actives, auto-detect them.
      const payload = { ...values };
      if (!payload.actives?.length && payload.ingredients) payload.actives = detectActives(payload.ingredients, payload.name);

      const res = await fetch(productId ? `/api/products/${productId}` : "/api/products", {
        method: productId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => null);
      const data = res ? await res.json().catch(() => ({})) : {};

      if (!res?.ok) {
        toast.error(data.error || "Could not save product. Check your connection.");
        return;
      }
      toast.success(productId ? "Product updated" : "Product added");
      router.push("/products");
      router.refresh();
    },
    () => toast.error("Please fix the highlighted fields."),
  );

  const expiry = effectiveExpiry({
    openedAt: openedAt ? parseDateKey(openedAt) : null,
    paoMonths: typeof paoMonths === "number" ? paoMonths : null,
    expiresAt: expiresAt ? parseDateKey(expiresAt) : null,
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <Card className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="relative flex h-32 w-32 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-sky-400">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="Product" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1 text-xs text-slate-500">
                {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                {uploading ? "Uploading…" : "Add photo"}
              </span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadImage(file);
              }}
            />
          </label>
          <div className="grid flex-1 gap-4">
            <Field label="Product name" error={errors.name?.message}>
              <Input {...form.register("name")} placeholder="e.g. Hydrating Cleanser" autoComplete="off" />
            </Field>
            <Field label="Brand" error={errors.brand?.message}>
              <Input {...form.register("brand")} placeholder="e.g. CeraVe" autoComplete="off" />
            </Field>
          </div>
        </div>
        {imageUrl ? (
          <button type="button" className="text-xs font-medium text-rose-600" onClick={() => form.setValue("imageUrl", "", { shouldDirty: true })}>
            Remove photo
          </button>
        ) : null}

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">Type</p>
          <div className="flex flex-wrap gap-2">
            {PRODUCT_CATEGORIES.map((c) => (
              <Chip key={c} active={category === c} onClick={() => form.setValue("category", c, { shouldDirty: true })}>
                {CATEGORY_LABELS[c]}
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">When do you use it?</p>
          <div className="flex flex-wrap gap-2">
            {TIME_OF_USE_OPTIONS.map((t) => (
              <Chip key={t} active={timeOfUse === t} onClick={() => form.setValue("timeOfUse", t, { shouldDirty: true })}>
                {TIME_LABELS[t]}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="font-semibold text-slate-900">Ingredients & actives</h2>
          <p className="text-sm text-slate-600">Used to warn you about combinations that often irritate (e.g. retinol + acids).</p>
        </div>
        <Field label="Ingredient list (optional)" hint="Paste it from the box or the brand's website.">
          <Textarea rows={3} {...form.register("ingredients")} placeholder="Aqua, Niacinamide, Glycerin…" />
        </Field>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">Active ingredients</p>
            <Button type="button" size="sm" variant="ghost" onClick={detect}>
              <Wand2 className="mr-1.5 h-4 w-4" /> Detect from ingredients
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ACTIVES.map((a) => (
              <Chip key={a} active={selectedActives.includes(a)} onClick={() => toggleActive(a)}>
                {ACTIVE_LABELS[a]}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="font-semibold text-slate-900">Opened & expiry</h2>
          <p className="text-sm text-slate-600">
            Look for the open-jar symbol (e.g. <strong>12M</strong>) — that&apos;s how long it lasts once opened.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Opened on" error={errors.openedAt?.message}>
            <Input type="date" {...form.register("openedAt")} />
          </Field>
          <Field label="Lasts after opening">
            <Select {...form.register("paoMonths", { setValueAs: (v) => (v === "" || v === null ? null : Number(v)) })}>
              <option value="">Not sure</option>
              {PAO_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} months
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Printed expiry date" error={errors.expiresAt?.message}>
            <Input type="date" {...form.register("expiresAt")} />
          </Field>
        </div>
        {expiry ? (
          <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
            Use by <strong>{formatDateKeyLong(expiry)}</strong>. You&apos;ll get a reminder on the Today page 30 days before.
          </p>
        ) : null}
      </Card>

      <Card className="space-y-4 p-4 sm:p-6">
        <Field label="Notes" hint="How it works for you, reactions, where you bought it…">
          <Textarea rows={3} {...form.register("notes")} />
        </Field>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" {...form.register("isActive")} className="mt-0.5 h-5 w-5 rounded accent-sky-600" />
          <span>
            <span className="font-semibold text-slate-900">In use</span>
            <span className="block text-slate-600">Untick to pause it — it stays in your routines but won&apos;t appear in your daily checklist.</span>
          </span>
        </label>
      </Card>

      <div className="sticky bottom-20 z-10 flex gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:bg-slate-800/95 md:static md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        <Button type="submit" className="flex-1 md:flex-none" disabled={form.formState.isSubmitting || uploading}>
          {form.formState.isSubmitting ? "Saving…" : productId ? "Save changes" : "Add product"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
