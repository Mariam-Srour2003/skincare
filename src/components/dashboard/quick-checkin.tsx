"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ScalePicker } from "@/components/ui/rating-input";
import { SKIN_RATING_LABELS, STRESS_LABELS } from "@/lib/constants";

/** Two taps: how does your skin feel, how stressed are you. Saves on each tap. */
export function QuickCheckin({
  dateKey,
  skinRating,
  stressLevel,
}: {
  dateKey: string;
  skinRating: number | null;
  stressLevel: number | null;
}) {
  const router = useRouter();
  const [skin, setSkin] = useState(skinRating);
  const [stress, setStress] = useState(stressLevel);

  const save = async (patch: { skinRating?: number | null; stressLevel?: number | null }) => {
    const res = await fetch(`/api/daily/${dateKey}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      toast.error("Couldn't save your check-in. Try again.");
      return false;
    }
    router.refresh();
    return true;
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-bold">How does your skin feel today?</p>
        <ScalePicker
          name="Skin today"
          value={skin}
          labels={SKIN_RATING_LABELS}
          onChange={async (v) => {
            const prev = skin;
            setSkin(v);
            if (!(await save({ skinRating: v }))) setSkin(prev);
          }}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-bold">How stressed are you?</p>
        <ScalePicker
          name="Stress today"
          tone="dawn"
          value={stress}
          labels={STRESS_LABELS}
          onChange={async (v) => {
            const prev = stress;
            setStress(v);
            if (!(await save({ stressLevel: v }))) setStress(prev);
          }}
        />
      </div>
      <Link href={`/daily/${dateKey}`} className="inline-block text-sm font-bold text-sage underline-offset-4 hover:underline">
        Add notes, sleep, concerns or a photo
      </Link>
    </div>
  );
}
