import { AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";
import type { RoutineWarning } from "@/lib/ingredients";
import { cn } from "@/lib/utils";

export function RoutineWarnings({
  warnings,
  emptyText,
  compact = false,
}: {
  warnings: RoutineWarning[];
  emptyText?: string;
  compact?: boolean;
}) {
  if (warnings.length === 0) {
    return emptyText ? (
      <p className="flex items-start gap-2 rounded-2xl bg-sage-soft/60 p-4 text-sm text-sage-strong">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        {emptyText}
      </p>
    ) : null;
  }

  const sorted = [...warnings].sort((a, b) => (a.level === b.level ? 0 : a.level === "caution" ? -1 : 1));

  return (
    <ul className="space-y-2" aria-label="Routine checks">
      {sorted.map((w) => {
        const caution = w.level === "caution";
        const Icon = caution ? AlertTriangle : Lightbulb;
        return (
          <li
            key={w.title}
            className={cn("flex gap-3 rounded-2xl p-3.5 text-sm", caution ? "bg-warn-soft" : "bg-surface-2")}
          >
            <Icon className={cn("mt-0.5 size-4 shrink-0", caution ? "text-warn" : "text-muted")} aria-hidden />
            <span>
              <span className="block font-bold">{w.title}</span>
              {!compact ? <span className="mt-0.5 block text-muted">{w.detail}</span> : null}
            </span>
          </li>
        );
      })}
      {!compact ? (
        <li className="px-1 text-[12px] text-muted">General guidance based on ingredient names, not medical advice.</li>
      ) : null}
    </ul>
  );
}
