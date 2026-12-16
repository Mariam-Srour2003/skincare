"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { formatDateKeyShort } from "@/lib/dates";
import { ANGLE_LABELS } from "@/components/photos/photo-uploader";

export type Photo = { id: string; date: string; angle: string; note: string | null; url: string };

export function PhotoGrid({ photos, selectable, selected = [], onSelect }: { photos: Photo[]; selectable?: boolean; selected?: string[]; onSelect?: (id: string) => void }) {
  const [open, setOpen] = useState<Photo | null>(null);
  const router = useRouter();

  const remove = async (photo: Photo) => {
    if (!window.confirm("Delete this photo? This can't be undone.")) return;
    const res = await fetch(`/api/photos/${photo.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return toast.error("Could not delete photo");
    setOpen(null);
    toast.success("Photo deleted");
    router.refresh();
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {photos.map((p) => {
          const isSelected = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => (selectable && onSelect ? onSelect(p.id) : setOpen(p))}
              className={`group relative aspect-[3/4] overflow-hidden rounded-xl bg-slate-200 ring-offset-2 ${isSelected ? "ring-4 ring-sky-500" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`${ANGLE_LABELS[p.angle]} photo, ${p.date}`} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-6 text-left text-[11px] font-medium text-white">
                {formatDateKeyShort(p.date)} · {ANGLE_LABELS[p.angle]}
              </span>
              {isSelected ? (
                <span className="absolute right-1.5 top-1.5 rounded-full bg-sky-500 px-2 py-0.5 text-xs font-bold text-white">{selected.indexOf(p.id) + 1}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={() => setOpen(null)} role="dialog" aria-modal>
          <div className="relative max-h-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.url} alt="" className="max-h-[80vh] rounded-xl object-contain" />
            <div className="mt-2 flex items-center justify-between text-sm text-white">
              <span>
                {formatDateKeyShort(open.date)} · {ANGLE_LABELS[open.angle]}
              </span>
              <button type="button" onClick={() => remove(open)} className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 hover:bg-rose-600">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
            <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
