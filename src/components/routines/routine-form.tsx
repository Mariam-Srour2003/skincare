"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Moon, Plus, Sun, X } from "lucide-react";
import { toast } from "sonner";
import { routineSchema } from "@/lib/validators/routine";
import { DAYS_OF_WEEK } from "@/lib/constants";
import { CATEGORY_LABELS, checkRoutine, type Active } from "@/lib/skincare";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export type RoutineProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  timeOfUse: string;
  isActive: boolean;
  archived: boolean;
  actives: Active[];
  expiresOn: string | null;
};

type Period = "MORNING" | "NIGHT";
type Day = (typeof DAYS_OF_WEEK)[number];
type Step = { key: string; productId: string; instructions: string };

export type RoutineFormInitial = {
  name: string;
  period: Period;
  isDefault: boolean;
  daysOfWeek: Day[];
  items: Array<{ productId: string; instructions: string | null }>;
};

const SHORT_DAYS: Record<Day, string> = { MONDAY: "Mon", TUESDAY: "Tue", WEDNESDAY: "Wed", THURSDAY: "Thu", FRIDAY: "Fri", SATURDAY: "Sat", SUNDAY: "Sun" };

let keySeed = 0;
const newKey = () => `step-${++keySeed}-${Math.random().toString(36).slice(2, 7)}`;

function StepRow({
  step,
  index,
  count,
  products,
  period,
  onChange,
  onRemove,
  onMove,
}: {
  step: Step;
  index: number;
  count: number;
  products: RoutineProduct[];
  period: Period;
  onChange: (patch: Partial<Step>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: step.key });
  const selected = products.find((p) => p.id === step.productId);

  // Show usable products first; keep the currently-selected one even if it's paused/removed.
  const options = products.filter((p) => (!p.archived && p.isActive) || p.id === step.productId);
  const preferred = options.filter((p) => p.timeOfUse === "BOTH" || p.timeOfUse === period);
  const others = options.filter((p) => !preferred.includes(p));

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-xl border border-slate-200 bg-white p-3", isDragging && "z-10 shadow-lg")}
    >
      <div className="flex items-start gap-2">
        <button type="button" {...attributes} {...listeners} className="mt-2 cursor-grab touch-none rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Drag to reorder">
          <GripVertical className="h-5 w-5" />
        </button>
        <span className="mt-2.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{index + 1}</span>
        <div className="min-w-0 flex-1 space-y-2">
          <Select value={step.productId} onChange={(e) => onChange({ productId: e.target.value })} className={cn("h-11", !step.productId && "border-rose-300")} aria-label={`Product for step ${index + 1}`}>
            <option value="">Choose a product…</option>
            <optgroup label={period === "MORNING" ? "Morning products" : "Night products"}>
              {preferred.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.brand}
                  {p.archived ? " (removed)" : !p.isActive ? " (paused)" : ""}
                </option>
              ))}
            </optgroup>
            {others.length ? (
              <optgroup label="Other products">
                {others.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.brand}
                    {p.archived ? " (removed)" : !p.isActive ? " (paused)" : ""}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </Select>
          {selected ? <p className="text-xs text-slate-500">{CATEGORY_LABELS[selected.category]}</p> : null}
          <Input
            value={step.instructions}
            maxLength={500}
            onChange={(e) => onChange({ instructions: e.target.value })}
            placeholder="Note (optional) — e.g. pea-sized amount, wait 1 min"
          />
        </div>
        <div className="flex flex-col gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
            <ArrowDown className="h-4 w-4" />
          </button>
          <button type="button" onClick={onRemove} disabled={count === 1} className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30" aria-label="Remove step">
            <X className="h-4 w-4" />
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
  today,
  takenDays,
}: {
  products: RoutineProduct[];
  initial?: RoutineFormInitial;
  routineId?: string;
  today: string;
  /** Days already used by other weekday routines, per period, so we can grey them out. */
  takenDays: Record<Period, Partial<Record<Day, string>>>;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [period, setPeriod] = useState<Period>(initial?.period ?? "MORNING");
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false);
  const [days, setDays] = useState<Day[]>(initial?.daysOfWeek ?? []);
  const [steps, setSteps] = useState<Step[]>(
    initial?.items.length
      ? initial.items.map((i) => ({ key: newKey(), productId: i.productId, instructions: i.instructions ?? "" }))
      : [{ key: newKey(), productId: "", instructions: "" }],
  );
  const [submitting, setSubmitting] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const warnings = useMemo(
    () =>
      checkRoutine(
        period,
        steps
          .map((s) => byId.get(s.productId))
          .filter((p): p is RoutineProduct => !!p)
          .map((p) => ({ id: p.id, name: p.name, category: p.category, actives: p.actives, isActive: p.isActive && !p.archived, expiresOn: p.expiresOn })),
        today,
      ),
    [steps, period, byId, today],
  );

  const taken = takenDays[period];
  const toggleDay = (d: Day) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  const updateStep = (key: string, patch: Partial<Step>) => setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const move = (index: number, dir: -1 | 1) => setSteps((prev) => arrayMove(prev, index, index + dir));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps((prev) => arrayMove(prev, prev.findIndex((s) => s.key === active.id), prev.findIndex((s) => s.key === over.id)));
  };

  const payload = {
    name,
    period,
    isDefault,
    daysOfWeek: isDefault ? [] : days,
    items: steps.map((s, i) => ({ productId: s.productId, displayOrder: i + 1, instructions: s.instructions.trim() || null })),
  };
  const parsed = routineSchema.safeParse(payload);
  const fieldError = (path: string) => (triedSubmit && !parsed.success ? parsed.error.issues.find((i) => i.path[0] === path)?.message : undefined);
  const clashes = isDefault ? [] : days.filter((d) => taken[d]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTriedSubmit(true);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please complete the form");
      return;
    }
    if (clashes.length) {
      toast.error(`${clashes.map((d) => SHORT_DAYS[d]).join(", ")} already ${clashes.length > 1 ? "have" : "has"} a ${period.toLowerCase()} routine.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(routineId ? `/api/routines/${routineId}` : "/api/routines", {
        method: routineId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not save routine", { duration: 8000 });
        return;
      }
      toast.success(routineId ? "Routine updated — today's checklist is in sync" : "Routine created");
      router.push("/routines");
      router.refresh();
    } catch {
      toast.error("Could not save. Check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  const usable = products.filter((p) => !p.archived && p.isActive);

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {usable.length === 0 ? (
        <Alert tone="warning" title="You don't have any products yet">
          Add the products you use first, then come back to build the routine.{" "}
          <a href="/products/new" className="font-semibold underline">
            Add a product
          </a>
        </Alert>
      ) : null}

      <Card className="space-y-5 p-4 sm:p-6">
        <Field label="Routine name" error={fieldError("name")}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={period === "MORNING" ? "e.g. Morning basics" : "e.g. Retinol night"} maxLength={100} />
        </Field>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">When</p>
          <div className="grid grid-cols-2 gap-2">
            {(["MORNING", "NIGHT"] as const).map((p) => {
              const Icon = p === "MORNING" ? Sun : Moon;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  aria-pressed={period === p}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-colors",
                    period === p ? "border-sky-500 bg-sky-50 text-sky-800 dark:text-sky-200" : "border-slate-200 text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <Icon className="h-4 w-4" /> {p === "MORNING" ? "Morning" : "Night"}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="mt-0.5 h-5 w-5 accent-sky-600" />
            <span>
              <span className="font-semibold text-slate-900">Every day</span>
              <span className="block text-slate-600">Used on any day that doesn&apos;t have its own {period.toLowerCase()} routine.</span>
            </span>
          </label>

          {!isDefault ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900">On these days</p>
              <div className="grid grid-cols-7 gap-1.5">
                {DAYS_OF_WEEK.map((d) => {
                  const active = days.includes(d);
                  const owner = taken[d];
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      aria-pressed={active}
                      title={owner ? `Already used by “${owner}”` : undefined}
                      className={cn(
                        "rounded-xl border py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                        active && owner
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : active
                            ? "border-sky-500 bg-sky-500 text-white"
                            : owner
                              ? "border-dashed border-slate-300 text-slate-400"
                              : "border-slate-200 text-slate-700 hover:bg-slate-100",
                      )}
                    >
                      {SHORT_DAYS[d]}
                    </button>
                  );
                })}
              </div>
              {fieldError("daysOfWeek") ? <p className="text-xs text-rose-600">{fieldError("daysOfWeek")}</p> : null}
              {clashes.length ? (
                <p className="text-xs text-rose-600">
                  {clashes.map((d) => `${SHORT_DAYS[d]} is already used by “${taken[d]}”`).join(". ")}.
                </p>
              ) : Object.keys(taken).length ? (
                <p className="text-xs text-slate-500">Dashed days already have another {period.toLowerCase()} routine.</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </Card>

      <Card className="space-y-3 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Steps</h2>
            <p className="text-xs text-slate-500">In the order you apply them. Drag, or use the arrows.</p>
          </div>
          <Button type="button" size="sm" variant="secondary" className="shrink-0 whitespace-nowrap" onClick={() => setSteps((prev) => [...prev, { key: newKey(), productId: "", instructions: "" }])} disabled={steps.length >= 30}>
            <Plus className="mr-1 h-4 w-4" /> Add step
          </Button>
        </div>

        <DndContext id="routine-builder-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={steps.map((s) => s.key)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">
              {steps.map((step, index) => (
                <StepRow
                  key={step.key}
                  step={step}
                  index={index}
                  count={steps.length}
                  products={products}
                  period={period}
                  onChange={(patch) => updateStep(step.key, patch)}
                  onRemove={() => setSteps((prev) => prev.filter((s) => s.key !== step.key))}
                  onMove={(dir) => move(index, dir)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        {triedSubmit && steps.some((s) => !s.productId) ? <p className="text-xs text-rose-600">Choose a product for every step, or remove the empty ones.</p> : null}
      </Card>

      {warnings.length ? (
        <div className="space-y-2">
          {warnings.map((w) => (
            <Alert key={w.message} tone={w.level === "warning" ? "warning" : "tip"}>
              {w.message}
            </Alert>
          ))}
          <p className="px-1 text-xs text-slate-500">General guidance, not medical advice — your dermatologist&apos;s instructions come first. You can still save.</p>
        </div>
      ) : null}

      <div className="sticky bottom-20 z-10 flex gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:bg-slate-800/95 md:static md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        <Button type="submit" className="flex-1 md:flex-none" disabled={submitting}>
          {submitting ? "Saving…" : routineId ? "Save changes" : "Create routine"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
