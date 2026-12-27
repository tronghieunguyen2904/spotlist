"use client";

import { Link2, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { request } from "@/lib/client";
import type { Note, PlaceDto } from "@/lib/types";
import { NoteForm } from "./NoteForm";
import { PlaceExtras } from "./PlaceExtras";
import { PlaceInfo } from "./PlaceInfo";
import { card, errorBox, primaryButton } from "./ui/styles";

export function AddPlace() {
  const [link, setLink] = useState("");
  const [preview, setPreview] = useState<PlaceDto | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function lookup(event: React.FormEvent) {
    event.preventDefault();
    setPreview(null);
    setSaved(false);
    void run(async () => setPreview(await request<PlaceDto>("/api/places", "POST", { link })));
  }

  const save = (note: Note) =>
    run(async () => {
      await request(`/api/places/${preview!.id}`, "PUT", note);
      setSaved(true);
      setPreview(null);
      setLink("");
    });

  return (
    <div className="space-y-4">
      <form onSubmit={lookup} className={`${card} space-y-3`}>
        <label className="flex h-12 items-center gap-2 rounded-xl border border-border-strong px-3 focus-within:border-focus focus-within:ring-2 focus-within:ring-focus">
          <Link2 className="size-4 shrink-0 text-muted" />
          <input value={link} onChange={(e) => setLink(e.target.value)} required aria-label="Link Google Maps" placeholder="Dán link quán" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted" />
        </label>
        <button disabled={busy} className={`${primaryButton} w-full`}>
          <Search className="size-4" />
          {busy && !preview ? "Đang đọc trang quán…" : "Tìm quán"}
        </button>
      </form>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {saved && (
        <p role="status" className="rounded-xl bg-(--success-bg) px-3 py-2 text-sm text-(--success)">
          Đã lưu. <Link href="/" className="font-medium underline">Xem danh sách</Link>
        </p>
      )}

      {preview && (
        <>
          <p className="text-sm font-medium">{preview.note ? "Quán này đã lưu" : "Đúng quán này?"}</p>
          <div className={`${card} space-y-3`}>
            <PlaceInfo place={preview} />
            <PlaceExtras place={preview} />
          </div>
          <NoteForm key={preview.id} initial={preview.note} busy={busy} submitLabel={preview.note ? "Cập nhật ghi chú" : "Lưu vào danh sách"} onSave={save} />
        </>
      )}
    </div>
  );
}
