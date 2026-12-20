"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatKey } from "@/lib/dates";

type Note = { id: string; date: string; body: string };

/** Dated notes on a product: reactions, purging, results over time. */
export function ProductNotes({ productId, notes, today }: { productId: string; notes: Note[]; today: string }) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!body.trim()) return;
    setSaving(true);
    const res = await fetch(`/api/products/${productId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, body }),
    });
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error || "Couldn't add the note");
    setBody("");
    router.refresh();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this note?")) return;
    const res = await fetch(`/api/products/${productId}/notes/${id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("Couldn't delete the note");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Textarea
          aria-label="New note"
          rows={3}
          maxLength={2000}
          placeholder="e.g. Week 2: a bit of purging on the chin, less redness overall"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="date"
            aria-label="Note date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value || today)}
            className="w-44"
          />
          <Button onClick={add} disabled={saving || !body.trim()}>
            {saving ? "Adding…" : "Add note"}
          </Button>
        </div>
      </div>

      {notes.length ? (
        <ol className="relative space-y-4 border-l-2 border-line pl-5">
          {notes.map((n) => (
            <li key={n.id} className="relative">
              <span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-surface bg-sage" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-muted">{formatKey(n.date, { month: "long", day: "numeric", year: "numeric" })}</p>
                  <p className="mt-0.5 whitespace-pre-line">{n.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden />
                  <span className="sr-only">Delete note</span>
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">No notes yet. Write down how your skin reacts as you use it.</p>
      )}
    </div>
  );
}
