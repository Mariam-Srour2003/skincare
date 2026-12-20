"use client";

import { useMemo, useState } from "react";
import { Columns2, SplitSquareHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatKey } from "@/lib/dates";
import { MediaGrid, type MediaItem } from "@/components/media/media-grid";

function Caption({ item }: { item: MediaItem }) {
  return (
    <p className="mt-2 text-sm">
      <span className="font-bold">{formatKey(item.date, { month: "long", day: "numeric", year: "numeric" })}</span>
      {item.area ? <span className="text-muted">, {item.area}</span> : null}
    </p>
  );
}

/** Pick two photos to compare side by side or with a before/after slider. */
export function PhotoCompare({ items, today }: { items: MediaItem[]; today: string }) {
  const photos = useMemo(() => items.filter((i) => i.kind === "PHOTO"), [items]);
  const [picked, setPicked] = useState<string[]>([]);
  const [mode, setMode] = useState<"side" | "slider">("side");
  const [split, setSplit] = useState(50);
  const [comparing, setComparing] = useState(false);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));

  const [a, b] = picked
    .map((id) => photos.find((p) => p.id === id)!)
    .filter(Boolean)
    .sort((x, y) => x.date.localeCompare(y.date));

  const groups = useMemo(() => {
    const m = new Map<string, MediaItem[]>();
    for (const i of items) {
      const k = i.date.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), i]);
    }
    return [...m.entries()];
  }, [items]);

  return (
    <div className="space-y-8">
      {comparing && a && b ? (
        <section aria-label="Comparison" className="space-y-4 rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">
              {Math.round((new Date(b.date).getTime() - new Date(a.date).getTime()) / 86_400_000)} days apart
            </h2>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-line p-0.5" role="radiogroup" aria-label="Compare mode">
                {(
                  [
                    { v: "side", label: "Side by side", icon: Columns2 },
                    { v: "slider", label: "Slider", icon: SplitSquareHorizontal },
                  ] as const
                ).map(({ v, label, icon: Icon }) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={mode === v}
                    onClick={() => setMode(v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold",
                      mode === v ? "bg-surface-2 text-ink" : "text-muted",
                    )}
                  >
                    <Icon className="size-4" aria-hidden /> {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setComparing(false)}
                className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2"
              >
                <X className="size-4" aria-hidden />
                <span className="sr-only">Close comparison</span>
              </button>
            </div>
          </div>

          {mode === "side" ? (
            <div className="grid grid-cols-2 gap-3">
              {[a, b].map((p) => (
                <figure key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" className="aspect-[3/4] w-full rounded-2xl object-cover" />
                  <figcaption>
                    <Caption item={p} />
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div>
              <div className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.url} alt="" className="absolute inset-0 size-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={a.url}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                  style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
                />
                <div aria-hidden className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }} />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                aria-label="Before and after split"
                className="mx-auto mt-4 block w-full max-w-md accent-[var(--sage)]"
              />
              <div className="mx-auto flex max-w-md justify-between">
                <Caption item={a} />
                <Caption item={b} />
              </div>
            </div>
          )}
        </section>
      ) : null}

      {photos.length >= 2 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
          <span className="flex-1">
            {picked.length < 2
              ? `Pick ${2 - picked.length} ${picked.length ? "more photo" : "photos"} below to compare.`
              : "Two photos picked."}
          </span>
          {picked.length ? (
            <button type="button" className="font-bold text-muted hover:text-ink" onClick={() => setPicked([])}>
              Clear
            </button>
          ) : null}
          <button
            type="button"
            disabled={picked.length < 2}
            onClick={() => {
              setComparing(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="rounded-full bg-sage px-4 py-2 font-bold text-white disabled:opacity-40 dark:text-[#0f1714]"
          >
            Compare
          </button>
        </div>
      ) : null}

      {groups.map(([month, list]) => (
        <section key={month} className="space-y-3">
          <h2 className="font-display text-xl font-bold">{formatKey(`${month}-01`, { month: "long", year: "numeric" })}</h2>
          {photos.length >= 2 ? (
            <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Pick photos to compare">
              {list
                .filter((i) => i.kind === "PHOTO")
                .map((p) => {
                  const on = picked.includes(p.id);
                  return (
                    <li key={p.id} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(p.id)}
                        className={cn("block size-16 overflow-hidden rounded-xl ring-offset-2 ring-offset-paper", on && "ring-2 ring-sage")}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={`Pick photo from ${p.date}`} className="size-full object-cover" />
                      </button>
                    </li>
                  );
                })}
            </ul>
          ) : null}
          <MediaGrid items={list} today={today} showDate />
        </section>
      ))}
    </div>
  );
}
