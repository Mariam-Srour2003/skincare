"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatKey } from "@/lib/dates";

export type MediaItem = {
  id: string;
  date: string; // yyyy-MM-dd
  kind: "PHOTO" | "VIDEO";
  url: string;
  caption: string | null;
  area: string | null;
};

export function MediaTile({ item, className }: { item: MediaItem; className?: string }) {
  return item.kind === "VIDEO" ? (
    <video
      src={item.url}
      controls
      playsInline
      preload="metadata"
      className={cn("size-full bg-black object-cover", className)}
      aria-label={item.caption ?? `Video from ${item.date}`}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.url}
      alt={item.caption ?? `Skin photo from ${formatKey(item.date, { month: "long", day: "numeric" })}`}
      className={cn("size-full object-cover", className)}
      loading="lazy"
    />
  );
}

/** Grid of media with delete and move-to-another-day. */
export function MediaGrid({ items, today, showDate = false }: { items: MediaItem[]; today: string; showDate?: boolean }) {
  const router = useRouter();
  const [moving, setMoving] = useState<string | null>(null);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this from your progress? This can't be undone.")) return;
    const res = await fetch(`/api/media/${id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("Couldn't delete it. Try again.");
    toast.success("Deleted");
    router.refresh();
  };

  const move = async (id: string, date: string) => {
    const res = await fetch(`/api/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error || "Couldn't move it");
    setMoving(null);
    toast.success(`Moved to ${formatKey(date, { month: "short", day: "numeric" })}`);
    router.refresh();
  };

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="relative aspect-[3/4] overflow-hidden bg-surface-2 [&>*]:absolute [&>*]:inset-0">
            <MediaTile item={item} />
          </div>
          <div className="space-y-1 p-3">
            {showDate ? (
              <Link href={`/daily/${item.date}`} className="block text-[13px] font-bold text-sage hover:underline">
                {formatKey(item.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
              </Link>
            ) : null}
            {item.area ? <p className="text-[13px] font-bold">{item.area}</p> : null}
            {item.caption ? <p className="text-[13px] text-muted">{item.caption}</p> : null}
            {moving === item.id ? (
              <input
                type="date"
                max={today}
                defaultValue={item.date}
                aria-label="Move to day"
                autoFocus
                onBlur={() => setMoving(null)}
                onChange={(e) => e.target.value && e.target.value !== item.date && move(item.id, e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-2 py-1 text-sm"
              />
            ) : (
              <div className="flex gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => setMoving(item.id)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-bold text-muted hover:bg-surface-2 hover:text-ink"
                >
                  <CalendarDays className="size-3.5" aria-hidden /> Change day
                </button>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-bold text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="size-3.5" aria-hidden /> Delete
                </button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
