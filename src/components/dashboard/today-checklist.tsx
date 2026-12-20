"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  productId: string;
  completed: boolean;
  routinePeriod: "MORNING" | "NIGHT";
  routineName: string;
  plannedOrder: number;
  plannedNote: string | null;
  product: { name: string; brand: string; imageUrl?: string | null };
};

export type ChecklistItem = Item;
type Period = "MORNING" | "NIGHT";

/**
 * Morning and night routines for one day. The morning panel is light with a
 * dawn edge; the night panel is a dark dusk panel in both themes.
 */
export function TodayChecklist({
  dateKey,
  items,
  readOnly = false,
  firstPeriod = "MORNING",
}: {
  dateKey: string;
  items: Item[];
  readOnly?: boolean;
  firstPeriod?: Period;
}) {
  const [localItems, setLocalItems] = useState(items);
  const [justTicked, setJustTicked] = useState<string | null>(null);
  const router = useRouter();

  const byPeriod = useMemo(
    () => ({
      MORNING: localItems.filter((i) => i.routinePeriod === "MORNING").sort((a, b) => a.plannedOrder - b.plannedOrder),
      NIGHT: localItems.filter((i) => i.routinePeriod === "NIGHT").sort((a, b) => a.plannedOrder - b.plannedOrder),
    }),
    [localItems],
  );

  const send = async (body: object) => {
    const res = await fetch(`/api/daily/${dateKey}/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Couldn't save. Check your connection and try again.");
    }
  };

  const toggle = async (item: Item) => {
    if (readOnly) return;
    const next = !item.completed;
    setLocalItems((prev) => prev.map((e) => (e.id === item.id ? { ...e, completed: next } : e)));
    if (next) setJustTicked(item.id);

    try {
      await send({ productId: item.productId, routinePeriod: item.routinePeriod, completed: next });
      const periodItems = localItems.filter((i) => i.routinePeriod === item.routinePeriod);
      const allDone = periodItems.every((i) => (i.id === item.id ? next : i.completed));
      if (next && allDone && periodItems.length > 1) {
        toast.success(item.routinePeriod === "MORNING" ? "Morning routine done" : "Night routine done");
      }
      router.refresh();
    } catch (error) {
      toast.error((error as Error).message);
      setLocalItems((prev) => prev.map((e) => (e.id === item.id ? { ...e, completed: item.completed } : e)));
    }
  };

  const setAll = async (period: Period, completed: boolean) => {
    const before = localItems;
    setLocalItems((prev) => prev.map((e) => (e.routinePeriod === period ? { ...e, completed } : e)));
    try {
      await send({ routinePeriod: period, completed });
      router.refresh();
    } catch (error) {
      toast.error((error as Error).message);
      setLocalItems(before);
    }
  };

  const order: Period[] = firstPeriod === "NIGHT" ? ["NIGHT", "MORNING"] : ["MORNING", "NIGHT"];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {order.map((period) => {
        const list = byPeriod[period];
        const done = list.filter((i) => i.completed).length;
        const night = period === "NIGHT";
        const Icon = night ? Moon : Sun;
        const allDone = list.length > 0 && done === list.length;

        return (
          <section
            key={period}
            aria-labelledby={`${period}-title`}
            className={cn(
              "relative overflow-hidden rounded-3xl p-5 sm:p-6",
              night ? "bg-dusk text-[#ecebff]" : "border border-line bg-surface",
            )}
          >
            {!night && <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-dawn" />}

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-full",
                    night ? "bg-dusk-2 text-lavender" : "bg-dawn-soft text-dawn-ink",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h2 id={`${period}-title`} className="font-display text-2xl font-bold">
                    {night ? "Night" : "Morning"}
                  </h2>
                  <p className={cn("text-sm", night ? "text-lavender/75" : "text-muted")}>
                    {list.length === 0 ? "No routine for this day" : `${done} of ${list.length} steps${allDone ? ", all done" : ""}`}
                  </p>
                </div>
              </div>

              {!readOnly && list.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setAll(period, !allDone)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[13px] font-bold transition-colors",
                    night ? "text-lavender hover:bg-dusk-2" : "text-sage hover:bg-sage-soft",
                  )}
                >
                  {allDone ? "Clear all" : "Mark all done"}
                </button>
              ) : null}
            </div>

            {list.length > 0 ? (
              <div
                className={cn("mt-4 h-1.5 overflow-hidden rounded-full", night ? "bg-dusk-2" : "bg-surface-2")}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={list.length}
                aria-valuenow={done}
                aria-label={`${night ? "Night" : "Morning"} progress`}
              >
                <div
                  className={cn("h-full rounded-full transition-[width] duration-300", night ? "bg-lavender" : "bg-dawn")}
                  style={{ width: `${(done / list.length) * 100}%` }}
                />
              </div>
            ) : null}

            {list.length === 0 ? (
              <p className={cn("mt-5 text-sm", night ? "text-lavender/75" : "text-muted")}>
                {readOnly ? (
                  "Nothing was planned."
                ) : (
                  <>
                    <Link
                      href="/routines/new"
                      className={cn("font-bold underline underline-offset-4", night ? "text-lavender" : "text-sage")}
                    >
                      Create a {night ? "night" : "morning"} routine
                    </Link>{" "}
                    to see its steps here.
                  </>
                )}
              </p>
            ) : (
              <>
                <p className={cn("mt-4 text-[13px]", night ? "text-lavender/70" : "text-muted")}>{list[0].routineName}</p>
                <ol className="mt-2 space-y-1.5">
                  {list.map((item, index) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.completed}
                        disabled={readOnly}
                        onClick={() => toggle(item)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors disabled:cursor-default",
                          night
                            ? item.completed
                              ? "bg-dusk-2/70"
                              : "bg-dusk-2 hover:bg-dusk-line"
                            : item.completed
                              ? "bg-surface-2/60"
                              : "bg-surface-2 hover:bg-line",
                        )}
                      >
                        <span
                          key={item.completed ? `${item.id}-on` : `${item.id}-off`}
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-full border-2 font-display text-sm font-bold",
                            item.completed
                              ? night
                                ? "border-lavender bg-lavender text-dusk"
                                : "border-sage bg-sage text-white dark:text-[#0f1714]"
                              : night
                                ? "border-dusk-line text-lavender/80"
                                : "border-line text-muted",
                            item.completed && justTicked === item.id && "tick-pop",
                          )}
                        >
                          {item.completed ? <Check className="size-4" strokeWidth={3} aria-hidden /> : index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block font-bold leading-snug",
                              item.completed && (night ? "text-lavender/60 line-through" : "text-muted line-through"),
                            )}
                          >
                            {item.product.name}
                          </span>
                          <span className={cn("mt-0.5 line-clamp-2 block text-[13px]", night ? "text-lavender/70" : "text-muted")}>
                            {item.product.brand}
                            {item.plannedNote ? ` – ${item.plannedNote}` : ""}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
