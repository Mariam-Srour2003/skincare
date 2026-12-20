"use client";

import { cn } from "@/lib/utils";

/** A 1–5 picker rendered as five labelled segments. Click the selected value again to clear. */
export function ScalePicker({
  value,
  onChange,
  labels,
  name,
  tone = "sage",
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  labels: Record<number, string>;
  name: string;
  tone?: "sage" | "dawn";
}) {
  return (
    <div role="radiogroup" aria-label={name} className="grid grid-cols-5 gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(active ? null : n)}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 text-center transition-colors",
              active
                ? tone === "sage"
                  ? "border-sage bg-sage-soft text-sage-strong"
                  : "border-dawn bg-dawn-soft text-dawn-ink"
                : "border-line bg-surface text-muted hover:border-muted/50 hover:text-ink",
            )}
          >
            <span className="font-display text-lg font-bold leading-none">{n}</span>
            <span className="text-[11px] leading-tight">{labels[n]}</span>
          </button>
        );
      })}
    </div>
  );
}
