"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { MEDIA_AREAS } from "@/lib/validators/daily";
import { uploadFile as uploadImage } from "@/lib/upload-client";
import { formatKey } from "@/lib/dates";

/**
 * Add one or more photos/short videos. With `fixedDate` the date is locked
 * (day page); otherwise any past date can be picked (for photos taken earlier).
 */
export function MediaUploader({
  today,
  fixedDate,
  onAdded,
  compact = false,
}: {
  today: string;
  fixedDate?: string;
  onAdded?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(fixedDate ?? today);
  const [area, setArea] = useState("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const onFiles = async (files: FileList) => {
    const list = Array.from(files);
    let added = 0;
    for (const [i, file] of list.entries()) {
      setBusy(list.length > 1 ? `Uploading ${i + 1} of ${list.length}…` : "Uploading…");
      try {
        const url = await uploadImage(file);
        const res = await fetch("/api/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            kind: file.type.startsWith("video/") ? "VIDEO" : "PHOTO",
            url,
            caption: caption || null,
            area: area || null,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Couldn't save the file");
        added += 1;
      } catch (e) {
        toast.error(`${file.name}: ${(e as Error).message}`);
      }
    }
    setBusy(null);
    if (fileRef.current) fileRef.current.value = "";
    if (added) {
      toast.success(
        `${added === 1 ? "Added" : `Added ${added} files`} to ${date === today ? "today" : formatKey(date, { month: "short", day: "numeric" })}`,
      );
      setCaption("");
      onAdded?.();
      router.refresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className={compact ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-3"}>
        {!fixedDate ? (
          <Field label="Day it was taken" htmlFor="media-date" hint="Pick an earlier day for a photo you didn't upload then.">
            <Input id="media-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
          </Field>
        ) : null}
        <Field label="Area" htmlFor="media-area">
          <Select id="media-area" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">Not set</option>
            {MEDIA_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Caption" htmlFor="media-caption">
          <Input
            id="media-caption"
            maxLength={180}
            placeholder="e.g. Morning light, no makeup"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </Field>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/mp4,video/webm,video/quicktime"
        multiple
        className="sr-only"
        onChange={(e) => e.target.files?.length && onFiles(e.target.files)}
      />
      <Button onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
        <Upload aria-hidden />
        {busy ?? "Add photos or videos"}
      </Button>
      <p className="text-[13px] text-muted">Photos up to 10 MB, short videos up to 60 MB. You can pick several at once.</p>
    </div>
  );
}
