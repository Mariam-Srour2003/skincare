export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-64 rounded-xl bg-surface-2" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-3xl bg-surface-2" />
        <div className="h-72 rounded-3xl bg-surface-2" />
      </div>
    </div>
  );
}
