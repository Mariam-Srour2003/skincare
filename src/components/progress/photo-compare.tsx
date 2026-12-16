"use client";

import { useState } from "react";
import { Columns2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhotoGrid, type Photo } from "@/components/photos/photo-grid";
import { formatDateKeyShort, daysBetween } from "@/lib/dates";
import { ANGLE_LABELS } from "@/components/photos/photo-uploader";

export function PhotoCompare({ photos }: { photos: Photo[] }) {
  const [comparing, setComparing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const pick = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-2)));

  const chosen = selected
    .map((id) => photos.find((p) => p.id === id))
    .filter((p): p is Photo => !!p)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-4">
      {photos.length >= 2 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={comparing ? "primary" : "secondary"}
            onClick={() => {
              setComparing((c) => !c);
              setSelected([]);
            }}
          >
            <Columns2 className="mr-1.5 h-4 w-4" />
            {comparing ? "Done comparing" : "Compare two photos"}
          </Button>
          {comparing ? <span className="text-sm text-slate-600">Pick {2 - chosen.length > 0 ? `${2 - chosen.length} more` : "any photo to swap"}.</span> : null}
        </div>
      ) : null}

      {comparing && chosen.length === 2 ? (
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-900 p-2">
          {chosen.map((p, i) => (
            <figure key={p.id} className="space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="aspect-[3/4] w-full rounded-xl object-cover" />
              <figcaption className="text-center text-xs text-white">
                {i === 0 ? "Before" : "After"} · {formatDateKeyShort(p.date)} · {ANGLE_LABELS[p.angle]}
              </figcaption>
            </figure>
          ))}
          <p className="col-span-2 pb-1 text-center text-xs text-slate-300">{daysBetween(chosen[0].date, chosen[1].date)} days apart</p>
        </div>
      ) : null}

      <PhotoGrid photos={photos} selectable={comparing} selected={selected} onSelect={pick} />
    </div>
  );
}
