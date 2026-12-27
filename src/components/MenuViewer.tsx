"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Xem ảnh thực đơn toàn màn hình: vuốt ngang để chuyển, chạm ảnh để phóng to. */
export function MenuViewer({ images, start, onClose }: { images: string[]; start: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
  }, [start]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="Thực đơn"
      className="m-0 h-dvh max-h-dvh w-screen max-w-none bg-black text-white"
    >
      <div
        ref={track}
        onScroll={(e) => {
          const next = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
          if (next !== index) {
            setIndex(next);
            setZoomed(false);
          }
        }}
        className={`scrollbar-clean flex h-full snap-x snap-mandatory ${zoomed ? "overflow-x-hidden" : "overflow-x-auto"}`}
      >
        {images.map((src, i) => (
          <div key={src} className={`h-full w-full shrink-0 snap-center overflow-auto ${zoomed && i === index ? "" : "grid place-items-center"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài */}
            <img
              src={src}
              alt={`Thực đơn ${i + 1}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onClick={() => setZoomed(!zoomed)}
              className={zoomed && i === index ? "w-[250%] max-w-none" : "max-h-full max-w-full object-contain"}
            />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-black/50 pt-[env(safe-area-inset-top)] pl-4">
        <span className="text-sm">{index + 1}/{images.length}</span>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Đóng ảnh" className="grid size-12 place-items-center">
          <X className="size-6" />
        </button>
      </div>
    </dialog>
  );
}
