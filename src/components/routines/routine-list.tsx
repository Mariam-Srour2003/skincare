"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Moon, Pencil, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { RoutineWarning } from "@/lib/ingredients";
import { RoutineWarnings } from "@/components/routines/routine-warnings";
import { cn } from "@/lib/utils";

export type RoutineCard = {
  id: string;
  name: string;
  period: "MORNING" | "NIGHT";
  isDefault: boolean;
  scheduleLabel: string;
  isToday: boolean;
  unscheduled: boolean;
  warnings: RoutineWarning[];
  items: Array<{ id: string; instructions: string | null; product: { id: string; name: string; brand: string; isActive: boolean } }>;
};

export function RoutineList({ routines }: { routines: RoutineCard[] }) {
  const router = useRouter();

  const remove = async (r: RoutineCard) => {
    if (!window.confirm(`Delete "${r.name}"? Days you've already tracked keep their steps.`)) return;
    const res = await fetch(`/api/routines/${r.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || "Couldn't delete the routine");
      return;
    }
    toast.success("Routine deleted");
    router.refresh();
  };

  const duplicate = async (r: RoutineCard) => {
    const res = await fetch(`/api/routines/${r.id}/duplicate`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error || "Couldn't duplicate the routine");
    toast.success("Copy created. Pick its days to schedule it.");
    router.push(`/routines/${data.id}/edit`);
  };

  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {routines.map((r) => {
        const night = r.period === "NIGHT";
        const Icon = night ? Moon : Sun;
        return (
          <li key={r.id} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface">
            <div className={cn("flex items-start justify-between gap-3 p-5", night ? "bg-dusk text-[#ecebff]" : "bg-dawn-soft text-dawn-ink")}>
              <div className="flex items-start gap-3">
                <Icon className={cn("mt-1 size-5 shrink-0", night ? "text-lavender" : "text-dawn-ink")} aria-hidden />
                <div>
                  <h3 className="font-display text-xl font-bold">{r.name}</h3>
                  <p className={cn("text-sm", night ? "text-lavender/80" : "text-dawn-ink/80")}>{r.scheduleLabel}</p>
                  {r.isToday ? (
                    <span
                      className={cn(
                        "mt-2 inline-block rounded-md px-2 py-0.5 text-[12px] font-bold",
                        night ? "bg-lavender text-dusk" : "bg-dawn-ink text-dawn-soft",
                      )}
                    >
                      Runs today
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0">
                <Link
                  href={`/routines/${r.id}/edit`}
                  className={cn("grid size-9 place-items-center rounded-full", night ? "hover:bg-dusk-2" : "hover:bg-white/50")}
                >
                  <Pencil className="size-4" aria-hidden />
                  <span className="sr-only">Edit {r.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => duplicate(r)}
                  className={cn("grid size-9 place-items-center rounded-full", night ? "hover:bg-dusk-2" : "hover:bg-white/50")}
                >
                  <Copy className="size-4" aria-hidden />
                  <span className="sr-only">Duplicate {r.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  className={cn("grid size-9 place-items-center rounded-full", night ? "hover:bg-dusk-2" : "hover:bg-white/50")}
                >
                  <Trash2 className="size-4" aria-hidden />
                  <span className="sr-only">Delete {r.name}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5">
              {r.unscheduled ? (
                <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
                  Not scheduled on any day yet.{" "}
                  <Link href={`/routines/${r.id}/edit`} className="font-bold underline underline-offset-2">
                    Pick days
                  </Link>
                </p>
              ) : null}
              <ol className="space-y-2">
                {r.items.map((item, i) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-[12px] font-bold">{i + 1}</span>
                    <span className="min-w-0 text-sm">
                      <Link href={`/products/${item.product.id}`} className="font-bold hover:underline">
                        {item.product.name}
                      </Link>
                      <span className="text-muted"> {item.product.brand}</span>
                      {!item.product.isActive ? <span className="text-warn"> (not in use, skipped)</span> : null}
                      {item.instructions ? <span className="block text-[13px] text-muted">{item.instructions}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
              {r.warnings.length ? (
                <div className="mt-auto">
                  <RoutineWarnings warnings={r.warnings} compact />
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
