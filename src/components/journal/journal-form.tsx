"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Droplet, Moon as SleepIcon } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RatingPicker } from "@/components/ui/rating-picker";
import { MOOD_FACES, SKIN_FACES, STRESS_FACES } from "@/lib/faces";
import { CONCERN_LABELS, CONCERNS, type Concern } from "@/lib/skincare";
import { cn } from "@/lib/utils";

export type JournalValues = {
  note: string | null;
  skinRating: number | null;
  mood: number | null;
  stress: number | null;
  sleepHours: number | null;
  waterGlasses: number | null;
  concerns: Concern[];
};

async function save(dateKey: string, patch: Partial<JournalValues>) {
  const res = await fetch(`/api/daily/${dateKey}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  }).catch(() => null);
  if (!res) throw new Error("Could not save. Check your connection.");
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not save");
  }
}

/** Quick check-in on the dashboard: taps save immediately. */
export function QuickCheckIn({ dateKey, initial }: { dateKey: string; initial: JournalValues }) {
  const [values, setValues] = useState(initial);
  const router = useRouter();

  const set = async (patch: Partial<JournalValues>) => {
    const before = values;
    setValues((v) => ({ ...v, ...patch }));
    try {
      await save(dateKey, patch);
      router.refresh();
    } catch (e) {
      setValues(before);
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  };

  const filled = values.skinRating !== null || values.mood !== null || values.stress !== null;

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-900">How&apos;s your skin today?</h2>
          <p className="text-xs text-slate-500">{filled ? "Saved — tap again to change" : "Takes 5 seconds. Helps you spot patterns."}</p>
        </div>
        <Link href={`/daily/${dateKey}#journal`} className="text-sm font-semibold text-sky-600">
          Full journal
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <RatingPicker label="Skin" faces={SKIN_FACES} value={values.skinRating} onChange={(v) => set({ skinRating: v })} />
        <RatingPicker label="Mood" faces={MOOD_FACES} value={values.mood} onChange={(v) => set({ mood: v })} />
        <RatingPicker label="Stress" faces={STRESS_FACES} value={values.stress} onChange={(v) => set({ stress: v })} />
      </div>
    </Card>
  );
}

/** Full journal for one day. */
export function JournalForm({ dateKey, initial, readOnly }: { dateKey: string; initial: JournalValues; readOnly?: boolean }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const router = useRouter();

  const set = (patch: Partial<JournalValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
  };

  const toggleConcern = (c: Concern) =>
    set({ concerns: values.concerns.includes(c) ? values.concerns.filter((x) => x !== c) : [...values.concerns, c] });

  const onSave = async () => {
    setSaving(true);
    try {
      await save(dateKey, values);
      setDirty(false);
      toast.success("Journal saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const numberOrNull = (v: string) => (v === "" ? null : Number(v));

  return (
    <Card id="journal" className="scroll-mt-24 space-y-5 p-4 sm:p-6">
      <div>
        <h2 className="section-title text-xl text-slate-900">Skin journal</h2>
        <p className="text-sm text-slate-600">Track how your skin, mood and habits change together.</p>
      </div>

      <fieldset disabled={readOnly} className="space-y-5 disabled:opacity-60">
        <div className="grid gap-4 md:grid-cols-3">
          <RatingPicker label="Skin" faces={SKIN_FACES} value={values.skinRating} onChange={(v) => set({ skinRating: v })} hints={["Bad", "Great"]} />
          <RatingPicker label="Mood" faces={MOOD_FACES} value={values.mood} onChange={(v) => set({ mood: v })} hints={["Low", "Great"]} />
          <RatingPicker label="Stress" faces={STRESS_FACES} value={values.stress} onChange={(v) => set({ stress: v })} hints={["Calm", "Very high"]} />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">What did you notice?</p>
          <div className="flex flex-wrap gap-2">
            {CONCERNS.map((c) => {
              const active = values.concerns.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleConcern(c)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm transition-colors",
                    active ? "border-rose-300 bg-rose-50 text-rose-800 dark:text-rose-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
                  )}
                >
                  {CONCERN_LABELS[c]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <SleepIcon className="h-4 w-4 text-violet-500" /> Sleep (hours)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={24}
              step={0.5}
              value={values.sleepHours ?? ""}
              onChange={(e) => set({ sleepHours: numberOrNull(e.target.value) })}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-100"
              placeholder="e.g. 7.5"
            />
          </label>
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Droplet className="h-4 w-4 text-sky-500" /> Water (glasses)
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" className="h-11 w-11 px-0" onClick={() => set({ waterGlasses: Math.max(0, (values.waterGlasses ?? 0) - 1) })} aria-label="One glass less">
                −
              </Button>
              <span className="w-12 text-center text-lg font-semibold text-slate-900">{values.waterGlasses ?? 0}</span>
              <Button type="button" variant="secondary" className="h-11 w-11 px-0" onClick={() => set({ waterGlasses: Math.min(30, (values.waterGlasses ?? 0) + 1) })} aria-label="One glass more">
                +
              </Button>
            </div>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm font-semibold text-slate-900">Notes</span>
          <Textarea
            rows={3}
            maxLength={2000}
            value={values.note ?? ""}
            onChange={(e) => set({ note: e.target.value })}
            placeholder="New product reaction, period, weather, diet, anything that might matter…"
          />
        </label>
      </fieldset>

      {!readOnly ? (
        <div className="flex items-center justify-end gap-3">
          {dirty ? <span className="text-xs text-amber-600">Unsaved changes</span> : null}
          <Button onClick={onSave} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save journal"}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
