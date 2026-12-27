"use client";

import { useState } from "react";
import type { Note, Status } from "@/lib/types";
import { field, primaryButton } from "./ui/styles";

const STATUSES: [Status, string][] = [
  ["want", "Muốn đi"],
  ["visited", "Đã đi"],
  ["skip", "Không quay lại"],
];

export function NoteForm({
  initial,
  busy,
  submitLabel = "Lưu ghi chú",
  onSave,
}: {
  initial: Note | null;
  busy: boolean;
  submitLabel?: string;
  onSave: (note: Note) => void;
}) {
  const [status, setStatus] = useState<Status>(initial?.status ?? "want");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    onSave({ note: value("note"), tags: value("tags").split(","), status });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <textarea name="note" rows={2} defaultValue={initial?.note ?? ""} aria-label="Ghi chú" placeholder="Ghi chú (đi sáng, gà lá é…)" className={field} />
      <input name="tags" defaultValue={initial?.tags.join(", ") ?? ""} aria-label="Tag" placeholder="Tag, cách nhau bằng dấu phẩy" className={field} />
      <div role="radiogroup" aria-label="Trạng thái" className="flex gap-1 rounded-xl bg-background p-1">
        {STATUSES.map(([value, label]) => (
          <button key={value} type="button" role="radio" aria-checked={status === value} onClick={() => setStatus(value)} className="h-11 flex-1 rounded-lg text-sm text-muted aria-checked:bg-surface aria-checked:font-medium aria-checked:text-foreground aria-checked:shadow-(--shadow-segment-thumb)">
            {label}
          </button>
        ))}
      </div>
      <button disabled={busy} className={`${primaryButton} w-full`}>
        {busy ? "Đang lưu…" : submitLabel}
      </button>
    </form>
  );
}
