"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScalePicker } from "@/components/ui/rating-input";
import { CONCERN_OPTIONS, SKIN_RATING_LABELS, STRESS_LABELS } from "@/lib/constants";

export type JournalValues = {
  note: string | null;
  skinRating: number | null;
  stressLevel: number | null;
  sleepHours: number | null;
  waterGlasses: number | null;
  concerns: string[];
  photoUrl: string | null;
};

export async function uploadImage(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data.url as string;
}

export function DayJournal({ dateKey, initial }: { dateKey: string; initial: JournalValues }) {
  const router = useRouter();
  const [values, setValues] = useState<JournalValues>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  const set = <K extends keyof JournalValues>(key: K, value: JournalValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const toggleConcern = (c: string) =>
    set("concerns", values.concerns.includes(c) ? values.concerns.filter((x) => x !== c) : [...values.concerns, c]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/daily/${dateKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save the entry");
      toast.success("Journal saved");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = async (file: File) => {
    setUploading(true);
    try {
      set("photoUrl", await uploadImage(file));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-7">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-bold">Skin</p>
          <ScalePicker name="Skin" value={values.skinRating} labels={SKIN_RATING_LABELS} onChange={(v) => set("skinRating", v)} />
        </div>
        <div>
          <p className="mb-2 text-sm font-bold">Stress</p>
          <ScalePicker
            name="Stress"
            tone="dawn"
            value={values.stressLevel}
            labels={STRESS_LABELS}
            onChange={(v) => set("stressLevel", v)}
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="sleep" className="mb-2 block text-sm font-bold">
            Sleep last night
          </label>
          <div className="flex items-center gap-2">
            <Input
              id="sleep"
              type="number"
              inputMode="decimal"
              min={0}
              max={24}
              step={0.5}
              className="w-28"
              value={values.sleepHours ?? ""}
              onChange={(e) => set("sleepHours", e.target.value === "" ? null : Math.min(24, Math.max(0, Number(e.target.value))))}
            />
            <span className="text-sm text-muted">hours</span>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-bold" id="water-label">
            Water
          </p>
          <div className="flex items-center gap-3" aria-labelledby="water-label">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="One glass less"
              onClick={() => set("waterGlasses", Math.max(0, (values.waterGlasses ?? 0) - 1))}
            >
              <Minus aria-hidden />
            </Button>
            <span className="min-w-16 text-center">
              <span className="font-display text-2xl font-bold">{values.waterGlasses ?? 0}</span>{" "}
              <span className="text-sm text-muted">{values.waterGlasses === 1 ? "glass" : "glasses"}</span>
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="One more glass"
              onClick={() => set("waterGlasses", Math.min(30, (values.waterGlasses ?? 0) + 1))}
            >
              <Plus aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Anything you noticed?</p>
        <div className="flex flex-wrap gap-2">
          {CONCERN_OPTIONS.map((c) => {
            const on = values.concerns.includes(c.value);
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggleConcern(c.value)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
                  on ? "border-sage bg-sage-soft text-sage-strong" : "border-line text-muted hover:text-ink",
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="note" className="mb-2 block text-sm font-bold">
          Notes
        </label>
        <Textarea
          id="note"
          rows={4}
          maxLength={2000}
          placeholder="New product reactions, what you ate, how you slept…"
          value={values.note ?? ""}
          onChange={(e) => set("note", e.target.value)}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Progress photo</p>
        <div className="flex flex-wrap items-end gap-4">
          {values.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={values.photoUrl} alt="Progress photo for this day" className="size-36 rounded-2xl object-cover" />
          ) : null}
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="user"
              className="sr-only"
              id="photo"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onPhoto(f);
              }}
            />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Camera aria-hidden />
              {uploading ? "Uploading…" : values.photoUrl ? "Replace photo" : "Add photo"}
            </Button>
            {values.photoUrl ? (
              <Button variant="danger-ghost" onClick={() => set("photoUrl", null)}>
                <Trash2 aria-hidden />
                Remove
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mt-2 text-[13px] text-muted">Same light and angle each time makes photos easier to compare.</p>
      </div>

      <div className="sticky bottom-24 z-10 flex items-center gap-3 md:bottom-6">
        <Button size="lg" onClick={save} disabled={saving || uploading || !dirty} className="shadow-lg shadow-black/5">
          {saving ? "Saving…" : "Save journal"}
        </Button>
        {dirty ? <span className="text-sm text-muted">Unsaved changes</span> : null}
      </div>
    </div>
  );
}
