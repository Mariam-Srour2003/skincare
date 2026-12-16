import { Card } from "@/components/ui/card";

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      {icon ? <div className="rounded-full bg-sky-50 p-3 text-sky-600">{icon}</div> : null}
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {description ? <p className="max-w-sm text-sm text-slate-600">{description}</p> : null}
      {action}
    </Card>
  );
}
