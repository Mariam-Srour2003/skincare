"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Moon, Plus, Sun, X } from "lucide-react";
import { toast } from "sonner";
import { DAYS_OF_WEEK, describeFrequency } from "@/lib/constants";
import { checkRoutine } from "@/lib/ingredients";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { RoutineWarnings } from "@/components/routines/routine-warnings";
import { cn } from "@/lib/utils";

export type RoutineProduct = {
  id: string;
  name: string;
  brand: string;
  isActive: boolean;
  category: string;
  timeOfUse: string;
  keyIngredients: string | null;
  frequencyPerWeek: number | null;
  asNeeded: boolean;
  amountPerUse: string | null;
  recommendation: string | null;
};

type Period = "MORNING" | "NIGHT";
type Day = (typeof DAYS_OF_WEEK)[number];
type Step = { key: string; productId: string; instructions: string };

export type RoutineInitial = {
  name: string;
  period: Period;
  isDefault: boolean;
  daysOfWeek: Day[];
  items: Array<{ productId: string; instructions: string | null }>;
};

const DAY_SHORT: Record<Day, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun",
};

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()));

function StepRow({
  step,
  index,
  count,
  period,
  products,
  onChange,
  onRemove,
  onMove,
  showErrors,
}: {
  showErrors: boolean;
  step: Step;
  index: number;
  count: number;
  period: Period;
  products: RoutineProduct[];
  onChange: (patch: Partial<Step>) => void;
  onRemove: () => void;
  onMove: (delta: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: step.key });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const product = products.find((p) => p.id === step.productId);

  const fits = (p: RoutineProduct) => p.timeOfUse === "BOTH" || p.timeOfUse === period;
  const active = products.filter((p) => p.isActive || p.id === step.productId);
  const suited = active.filter(fits);
  const others = active.filter((p) => !fits(p));

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn("rounded-2xl border border-line bg-surface p-3 sm:p-4", isDragging && "relative z-10 shadow-xl")}
    >
      <div className="flex items-start gap-2 sm:gap-3">
        <button
          type="button"
          suppressHydrationWarning
          {...attributes}
          {...listeners}
          className="mt-1.5 grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-surface-2 active:cursor-grabbing"
          aria-label={`Drag to reorder step ${index + 1}`}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <span className="mt-1.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 font-display text-sm font-bold">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <Select
            aria-label={`Product for step ${index + 1}`}
            value={step.productId}
            onChange={(e) => onChange({ productId: e.target.value })}
            aria-invalid={showErrors && !step.productId}
          >
            <option value="">Choose a product</option>
            <optgroup label={period === "MORNING" ? "For mornings" : "For nights"}>
              {suited.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.brand})
                </option>
              ))}
            </optgroup>
            {others.length ? (
              <optgroup label={period === "MORNING" ? "Set for night use" : "Set for morning use"}>
                {others.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.brand})
                  </option>
                ))}
              </optgroup>
            ) : null}
          </Select>
          {product && (product.amountPerUse || describeFrequency(product)) ? (
            <p className="text-[13px] text-muted">
              {[product.amountPerUse, describeFrequency(product)].filter(Boolean).join(", ")}
            </p>
          ) : null}
          <Input
            aria-label={`Instruction for step ${index + 1}`}
            placeholder="Instruction for this step (optional), e.g. wait 1 minute"
            maxLength={500}
            value={step.instructions}
            onChange={(e) => onChange({ instructions: e.target.value })}
          />
        </div>

        <div className="flex shrink-0 flex-col items-center gap-0.5">
          <button
            type="button"
            onClick={onRemove}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
          >
            <X className="size-4" aria-hidden />
            <span className="sr-only">Remove step {index + 1}</span>
          </button>
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-surface-2 disabled:opacity-30"
          >
            <ArrowUp className="size-4" aria-hidden />
            <span className="sr-only">Move step {index + 1} up</span>
          </button>
          <button
            type="button"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-surface-2 disabled:opacity-30"
          >
            <ArrowDown className="size-4" aria-hidden />
            <span className="sr-only">Move step {index + 1} down</span>
          </button>
        </div>
      </div>
    </li>
  );
}

export function RoutineForm({
  products,
  initial,
  routineId,
  defaults = {},
}: {
  products: RoutineProduct[];
  initial?: RoutineInitial;
  routineId?: string;
  /** Names of the current everyday routines, by period (excluding this one). */
  defaults?: Partial<Record<Period, string>>;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [period, setPeriod] = useState<Period>(initial?.period ?? "MORNING");
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? !defaults.MORNING);
  const [days, setDays] = useState<Day[]>(initial?.daysOfWeek ?? []);
  const [steps, setSteps] = useState<Step[]>(
    initial?.items.length
      ? initial.items.map((i) => ({ key: newKey(), productId: i.productId, instructions: i.instructions ?? "" }))
      : [{ key: newKey(), productId: "", instructions: "" }],
  );
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const warnings = useMemo(() => {
    const chosen = steps
      .map((s) => products.find((p) => p.id === s.productId))
      .filter((p): p is RoutineProduct => Boolean(p))
      .map((product) => ({ product }));
    return checkRoutine(period, chosen, isDefault ? 7 : Math.max(days.length, 1));
  }, [steps, products, period, isDefault, days]);

  const errors = {
    name: name.trim().length < 2 ? "Give the routine a name, e.g. Morning basics" : null,
    days: !isDefault && days.length === 0 ? "Pick at least one day, or use it on any day" : null,
    steps: steps.some((s) => !s.productId) ? "Choose a product for every step, or remove empty steps" : null,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setSteps((prev) => {
      const from = prev.findIndex((s) => s.key === active.id);
      const to = prev.findIndex((s) => s.key === over.id);
      return arrayMove(prev, from, to);
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.name || errors.days || errors.steps) {
      toast.error(errors.name ?? errors.days ?? errors.steps);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(routineId ? `/api/routines/${routineId}` : "/api/routines", {
        method: routineId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          period,
          isDefault,
          daysOfWeek: isDefault ? [] : days,
          items: steps.map((s, i) => ({ productId: s.productId, displayOrder: i + 1, instructions: s.instructions.trim() || null })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save the routine");
      toast.success(routineId ? "Routine saved" : "Routine created");
      router.push("/routines");
      router.refresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
      <div className="space-y-6">
        <Card className="space-y-6 p-5 sm:p-6">
          <Field label="Name" htmlFor="routine-name" error={submitted ? (errors.name ?? undefined) : undefined}>
            <Input
              id="routine-name"
              value={name}
              maxLength={100}
              placeholder="e.g. Differin nights"
              onChange={(e) => setName(e.target.value)}
              aria-invalid={submitted && Boolean(errors.name)}
            />
          </Field>

          <div>
            <p className="mb-2 text-sm font-bold">Time of day</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Time of day">
              {(["MORNING", "NIGHT"] as const).map((p) => {
                const on = period === p;
                const Icon = p === "MORNING" ? Sun : Moon;
                return (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPeriod(p)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-bold transition-colors",
                      on
                        ? p === "MORNING"
                          ? "border-dawn bg-dawn-soft text-dawn-ink"
                          : "border-dusk bg-dusk text-lavender"
                        : "border-line text-muted hover:text-ink",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {p === "MORNING" ? "Morning" : "Night"}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-bold">Which days</p>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-sage has-[:checked]:bg-sage-soft/50">
                <input type="radio" name="schedule" checked={isDefault} onChange={() => setIsDefault(true)} className="mt-1 accent-[var(--sage)]" />
                <span>
                  <span className="block text-sm font-bold">Any day without its own routine</span>
                  <span className="block text-[13px] text-muted">Your everyday {period === "MORNING" ? "morning" : "night"} routine.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-sage has-[:checked]:bg-sage-soft/50">
                <input type="radio" name="schedule" checked={!isDefault} onChange={() => setIsDefault(false)} className="mt-1 accent-[var(--sage)]" />
                <span>
                  <span className="block text-sm font-bold">Only on certain days</span>
                  <span className="block text-[13px] text-muted">On these days it replaces the everyday routine. Good for treatments like retinoids or exfoliants.</span>
                </span>
              </label>
            </div>
            {isDefault && defaults[period] ? (
              <p className="mt-2 text-[13px] text-warn">
                This replaces &ldquo;{defaults[period]}&rdquo; as your everyday {period === "MORNING" ? "morning" : "night"} routine.
              </p>
            ) : null}
            {!isDefault ? (
              <div className="mt-3 grid grid-cols-7 gap-1.5" role="group" aria-label="Days">
                {DAYS_OF_WEEK.map((d) => {
                  const on = days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDays((prev) => (on ? prev.filter((x) => x !== d) : [...prev, d]))}
                      className={cn(
                        "rounded-xl border py-2.5 text-[13px] font-bold transition-colors",
                        on ? "border-sage bg-sage text-white dark:text-[#0f1714]" : "border-line text-muted hover:text-ink",
                      )}
                    >
                      {DAY_SHORT[d]}
                    </button>
                  );
                })}
              </div>
            ) : null}
            {submitted && errors.days ? <p className="mt-2 text-[13px] text-danger">{errors.days}</p> : null}
          </div>
        </Card>

        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Steps</h2>
              <p className="text-sm text-muted">In the order you apply them. Drag or use the arrows to reorder.</p>
            </div>
          </div>

          {products.length === 0 ? (
            <p className="rounded-xl bg-surface-2 p-4 text-sm">Add some products first, then come back to build the routine.</p>
          ) : (
            <DndContext id="routine-builder" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={steps.map((s) => s.key)} strategy={verticalListSortingStrategy}>
                <ol className="space-y-2">
                  {steps.map((step, index) => (
                    <StepRow
                      key={step.key}
                      step={step}
                      index={index}
                      count={steps.length}
                      period={period}
                      showErrors={submitted}
                      products={products}
                      onChange={(patch) => setSteps((prev) => prev.map((s) => (s.key === step.key ? { ...s, ...patch } : s)))}
                      onRemove={() => setSteps((prev) => prev.filter((s) => s.key !== step.key))}
                      onMove={(delta) => setSteps((prev) => arrayMove(prev, index, index + delta))}
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          )}

          {submitted && errors.steps ? <p className="text-[13px] text-danger">{errors.steps}</p> : null}

          <Button
            variant="outline"
            onClick={() => setSteps((prev) => [...prev, { key: newKey(), productId: "", instructions: "" }])}
          >
            <Plus aria-hidden /> Add step
          </Button>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
        <RoutineWarnings warnings={warnings} emptyText="No clashes found between the products in this routine." />
        <div className="flex gap-2">
          <Button type="submit" size="lg" className="flex-1" disabled={saving || products.length === 0}>
            {saving ? "Saving…" : routineId ? "Save routine" : "Create routine"}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
        {routineId ? (
          <p className="text-[13px] text-muted">
            Saving updates today and future days. Days you&apos;ve already tracked keep the routine they had.
          </p>
        ) : null}
      </aside>
    </form>
  );
}
