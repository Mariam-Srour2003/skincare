import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

const styles = {
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900 dark:text-amber-200", Icon: AlertTriangle },
  danger: { box: "border-rose-200 bg-rose-50 text-rose-900 dark:text-rose-200", Icon: AlertTriangle },
  info: { box: "border-sky-200 bg-sky-50 text-sky-900 dark:text-sky-200", Icon: Info },
  tip: { box: "border-slate-200 bg-slate-50 text-slate-700", Icon: Lightbulb },
} as const;

export function Alert({ tone = "info", title, children, className }: { tone?: keyof typeof styles; title?: string; children?: React.ReactNode; className?: string }) {
  const { box, Icon } = styles[tone];
  return (
    <div className={cn("flex gap-3 rounded-xl border p-3 text-sm", box, className)} role={tone === "danger" || tone === "warning" ? "alert" : undefined}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="leading-relaxed">{children}</div> : null}
      </div>
    </div>
  );
}
