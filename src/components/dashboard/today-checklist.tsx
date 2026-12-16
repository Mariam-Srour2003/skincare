"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Moon, SkipForward, Sun, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChecklistItem = {
  id: string;
  productId: string;
  completed: boolean;
  skipped: boolean;
  routinePeriod: "MORNING" | "NIGHT";
  routineName: string;
  plannedOrder: number;
  plannedNote: string | null;
  product: { name: string; brand: string; imageUrl: string | null };
};

type Period = "MORNING" | "NIGHT";

const PERIODS: Record<Period, { label: string; Icon: typeof Sun }> = {
  MORNING: { label: "Morning", Icon: Sun },
  NIGHT: { label: "Night", Icon: Moon },
};

export function TodayChecklist({
  dateKey,
  items,
  focusPeriod = "MORNING",
  readOnly = false,
  readOnlyReason,
}: {
  dateKey: string;
  items: ChecklistItem[];
  focusPeriod?: Period;
  readOnly?: boolean;
  readOnlyReason?: string;
}) {
  const [localItems, setLocalItems] = useState(items);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const router = useRouter();

  // Re-sync when the server sends a new list (e.g. after router.refresh or navigating days).
  const [prevItems, setPrevItems] = useState(items);
  if (items !== prevItems) {
    setPrevItems(items);
    setLocalItems(items);
  }

  const order: Period[] = focusPeriod === "NIGHT" ? ["NIGHT", "MORNING"] : ["MORNING", "NIGHT"];

  const grouped = useMemo(() => {
    const by = (p: Period) => localItems.filter((i) => i.routinePeriod === p).sort((a, b) => a.plannedOrder - b.plannedOrder);
    return { MORNING: by("MORNING"), NIGHT: by("NIGHT") };
  }, [localItems]);

  const setBusy = (id: string, busy: boolean) =>
    setPending((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  const update = async (item: ChecklistItem, change: { completed?: boolean; skipped?: boolean }) => {
    if (readOnly || pending.has(item.id)) return;
    const next =
      change.skipped !== undefined
        ? { skipped: change.skipped, completed: change.skipped ? false : item.completed }
        : { completed: !!change.completed, skipped: false };

    setBusy(item.id, true);
    setLocalItems((prev) => prev.map((e) => (e.id === item.id ? { ...e, ...next } : e)));

    try {
      const res = await fetch(`/api/daily/${dateKey}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: item.productId, routinePeriod: item.routinePeriod, ...change }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save");
      }
      router.refresh();
    } catch (error) {
      setLocalItems((prev) => prev.map((e) => (e.id === item.id ? { ...e, completed: item.completed, skipped: item.skipped } : e)));
      toast.error(error instanceof Error ? error.message : "Could not save. Check your connection.");
    } finally {
      setBusy(item.id, false);
    }
  };

  const completeAll = async (period: Period, completed: boolean) => {
    if (readOnly) return;
    const before = localItems;
    setLocalItems((prev) => prev.map((e) => (e.routinePeriod === period && !e.skipped ? { ...e, completed } : e)));
    const res = await fetch(`/api/daily/${dateKey}/complete-all`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ routinePeriod: period, completed }),
    }).catch(() => null);
    if (!res?.ok) {
      setLocalItems(before);
      toast.error("Could not save. Check your connection.");
      return;
    }
    if (completed) toast.success(`${PERIODS[period].label} routine done ✨`);
    router.refresh();
  };

  if (localItems.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="font-semibold text-slate-900">Nothing planned for this day</p>
        <p className="mt-1 text-sm text-slate-600">
          Create a routine and choose which days it runs — or make it your everyday routine.
        </p>
        <Link href="/routines/new" className="mt-4 inline-block">
          <Button size="sm">Create a routine</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {readOnly && readOnlyReason ? <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-600">{readOnlyReason}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {order.map((period) => {
          const list = grouped[period];
          const { label, Icon } = PERIODS[period];
          const countable = list.filter((i) => !i.skipped);
          const done = countable.filter((i) => i.completed).length;
          const allDone = countable.length > 0 && done === countable.length;

          return (
            <Card key={period} className={cn("p-4 sm:p-5", allDone && "border-emerald-200")}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-lg p-1.5", period === "MORNING" ? "bg-amber-50 text-amber-600" : "bg-violet-50 text-violet-600")}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-900">{label}</h3>
                    {list[0] ? <p className="text-xs text-slate-500">{list[0].routineName}</p> : null}
                  </div>
                </div>
                {list.length > 0 ? (
                  <span className={cn("text-sm font-semibold", allDone ? "text-emerald-600" : "text-slate-500")}>
                    {done}/{countable.length}
                  </span>
                ) : null}
              </div>

              {list.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No {label.toLowerCase()} routine for this day.</p>
              ) : (
                <>
                  <ul className="mt-4 space-y-2">
                    {list.map((item, index) => (
                      <li
                        key={item.id}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-2.5 transition-colors",
                          item.completed
                            ? "border-emerald-200 bg-emerald-50"
                            : item.skipped
                              ? "border-dashed border-slate-300 bg-slate-50"
                              : "border-slate-200 bg-white",
                        )}
                      >
                        <button
                          type="button"
                          disabled={readOnly || item.skipped || pending.has(item.id)}
                          onClick={() => update(item, { completed: !item.completed })}
                          aria-label={item.completed ? `Mark ${item.product.name} not done` : `Mark ${item.product.name} done`}
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                            item.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent hover:border-sky-400",
                            (readOnly || item.skipped) && "opacity-50",
                          )}
                        >
                          <Check className="h-5 w-5" strokeWidth={3} />
                        </button>

                        {item.product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.product.imageUrl} alt="" className="hidden h-10 w-10 shrink-0 rounded-lg object-cover sm:block" />
                        ) : null}

                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "truncate text-sm font-semibold",
                              item.completed || item.skipped ? "text-slate-500 line-through" : "text-slate-900",
                            )}
                          >
                            <span className="mr-1 text-slate-400">{index + 1}.</span>
                            {item.product.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.skipped ? "Skipped today" : item.product.brand}
                          </p>
                          {item.plannedNote ? <p className="mt-0.5 text-xs text-sky-700 dark:text-sky-300">{item.plannedNote}</p> : null}
                        </div>

                        {!readOnly && !item.completed ? (
                          <button
                            type="button"
                            disabled={pending.has(item.id)}
                            onClick={() => update(item, { skipped: !item.skipped })}
                            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                            title={item.skipped ? "Undo skip" : "Skip this step today (e.g. irritated skin)"}
                          >
                            {item.skipped ? <Undo2 className="h-3.5 w-3.5" /> : <SkipForward className="h-3.5 w-3.5" />}
                            <span className="hidden sm:inline">{item.skipped ? "Undo" : "Skip"}</span>
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {!readOnly && countable.length > 1 ? (
                    <div className="mt-3 flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => completeAll(period, !allDone)}>
                        <CheckCheck className="mr-1.5 h-4 w-4" />
                        {allDone ? "Untick all" : "Mark all done"}
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
