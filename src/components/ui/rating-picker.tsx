"use client";

import { cn } from "@/lib/utils";


/** 1–5 picker with emoji faces. Clicking the selected value clears it. */
export function RatingPicker({
  label,
  value,
  onChange,
  faces,
  hints,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  faces: string[];
  hints?: [string, string];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-slate-900">{label}</legend>
      <div className="flex gap-1.5">
        {faces.map((face, i) => {
          const v = i + 1;
          const active = value === v;
          return (
            <button
              key={v}
              type="button"
              onClick={() => onChange(active ? null : v)}
              aria-pressed={active}
              aria-label={`${label}: ${v} of 5`}
              className={cn(
                "flex h-11 flex-1 items-center justify-center rounded-xl border text-xl transition-all",
                active
                  ? "scale-105 border-sky-500 bg-sky-50 shadow-sm"
                  : "border-slate-200 bg-white opacity-70 hover:opacity-100",
              )}
            >
              {face}
            </button>
          );
        })}
      </div>
      {hints ? (
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>{hints[0]}</span>
          <span>{hints[1]}</span>
        </div>
      ) : null}
    </fieldset>
  );
}
