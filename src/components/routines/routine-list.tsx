"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Copy, ListChecks, Moon, Pencil, Plus, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DAYS_OF_WEEK } from "@/lib/constants";
import type { RoutineWarning } from "@/lib/skincare";
import { cn } from "@/lib/utils";

export type RoutineSummary = {
  id: string;
  name: string;
  period: "MORNING" | "NIGHT";
  isDefault: boolean;
  days: string[];
  items: Array<{ id: string; instructions: string | null; product: { name: string; brand: string; unavailable: boolean } }>;
  warnings: RoutineWarning[];
};

const SHORT: Record<string, string> = { MONDAY: "Mon", TUESDAY: "Tue", WEDNESDAY: "Wed", THURSDAY: "Thu", FRIDAY: "Fri", SATURDAY: "Sat", SUNDAY: "Sun" };

function scheduleLabel(r: RoutineSummary) {
  if (r.isDefault) return "Every day (unless another routine is set)";
  if (r.days.length === 0) return "Not scheduled — edit to pick days";
  if (r.days.length === 7) return "Every day";
  return DAYS_OF_WEEK.filter((d) => r.days.includes(d)).map((d) => SHORT[d]).join(", ");
}

/** Who runs on which day, for each period. */
function WeekPlan({ routines }: { routines: RoutineSummary[] }) {
  const pick = (period: "MORNING" | "NIGHT", day: string) =>
    routines.find((r) => r.period === period && !r.isDefault && r.days.includes(day)) ?? routines.find((r) => r.period === period && r.isDefault);

  const cell = (period: "MORNING" | "NIGHT", d: string) => {
    const r = pick(period, d);
    return (
      <Link
        href={r ? `/routines/${r.id}/edit` : `/routines/new?period=${period}`}
        className={cn(
          "flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs",
          r ? (period === "MORNING" ? "bg-amber-50 text-amber-900 dark:text-amber-200" : "bg-violet-50 text-violet-900 dark:text-violet-200") : "border border-dashed border-slate-300 text-slate-400",
        )}
        title={r?.name ?? "Nothing planned — tap to add"}
      >
        {period === "MORNING" ? <Sun className="h-3.5 w-3.5 shrink-0 text-amber-500" /> : <Moon className="h-3.5 w-3.5 shrink-0 text-violet-500" />}
        <span className="truncate">{r?.name ?? "Nothing planned"}</span>
      </Link>
    );
  };

  return (
    <Card className="p-4">
      <h2 className="mb-3 font-semibold text-slate-900">Your week</h2>
      <ul className="space-y-1.5">
        {DAYS_OF_WEEK.map((d) => (
          <li key={d} className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">{SHORT[d]}</span>
            {cell("MORNING", d)}
            {cell("NIGHT", d)}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function RoutineList({ routines }: { routines: RoutineSummary[] }) {
  const router = useRouter();

  const remove = async (r: RoutineSummary) => {
    if (!window.confirm(`Delete “${r.name}”? Past days keep their history.`)) return;
    const res = await fetch(`/api/routines/${r.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return toast.error("Could not delete routine");
    toast.success("Routine deleted");
    router.refresh();
  };

  const duplicate = async (r: RoutineSummary) => {
    const res = await fetch(`/api/routines/${r.id}/duplicate`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return toast.error(data.error || "Could not duplicate");
    toast.success("Copy created — pick its days");
    router.push(`/routines/${data.id}/edit`);
  };

  if (routines.length === 0) {
    return (
      <EmptyState
        icon={<ListChecks className="h-6 w-6" />}
        title="No routines yet"
        description="Start with an everyday morning routine (cleanser → moisturizer → sunscreen) and an everyday night one. Add special days later."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/routines/new?period=MORNING">
              <Button>
                <Sun className="mr-1.5 h-4 w-4" /> Morning routine
              </Button>
            </Link>
            <Link href="/routines/new?period=NIGHT">
              <Button variant="secondary">
                <Moon className="mr-1.5 h-4 w-4" /> Night routine
              </Button>
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <WeekPlan routines={routines} />
      {(["MORNING", "NIGHT"] as const).map((period) => {
        const list = routines.filter((r) => r.period === period);
        return (
          <div key={period} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                {period === "MORNING" ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-violet-500" />}
                {period === "MORNING" ? "Morning" : "Night"}
              </h2>
              <Link href={`/routines/new?period=${period}`} className="flex items-center gap-1 text-sm font-semibold text-sky-600">
                <Plus className="h-4 w-4" /> Add
              </Link>
            </div>
            {list.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">No {period.toLowerCase()} routine yet.</p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {list.map((r) => (
                  <Card key={r.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">{r.name}</h3>
                        <p className={cn("text-xs", r.days.length === 0 && !r.isDefault ? "text-rose-600" : "text-slate-500")}>{scheduleLabel(r)}</p>
                      </div>
                      {r.isDefault ? <Badge tone="sky">Everyday</Badge> : null}
                    </div>

                    <ol className="space-y-1.5">
                      {r.items.map((item, i) => (
                        <li key={item.id} className="flex gap-2 text-sm">
                          <span className="w-5 shrink-0 text-right text-slate-400">{i + 1}.</span>
                          <span className={cn("min-w-0", item.product.unavailable && "text-slate-400 line-through")}>
                            <span className="font-medium text-slate-900">{item.product.name}</span>{" "}
                            <span className="text-slate-500">· {item.product.brand}</span>
                            {item.instructions ? <span className="block text-xs text-sky-700 dark:text-sky-300">{item.instructions}</span> : null}
                          </span>
                        </li>
                      ))}
                    </ol>

                    {r.warnings.length ? (
                      <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          {r.warnings[0].message}
                          {r.warnings.length > 1 ? ` (+${r.warnings.length - 1} more)` : ""}
                        </span>
                      </p>
                    ) : null}

                    <div className="flex gap-2">
                      <Link href={`/routines/${r.id}/edit`} className="flex-1">
                        <Button size="sm" variant="secondary" className="w-full">
                          <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                        </Button>
                      </Link>
                      <Button size="sm" variant="ghost" onClick={() => duplicate(r)} aria-label={`Duplicate ${r.name}`}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(r)} aria-label={`Delete ${r.name}`} className="text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
