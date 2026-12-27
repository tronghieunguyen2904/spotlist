"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Bảng trượt từ đáy trên điện thoại, nằm giữa trên máy tính; full = toàn màn hình trên điện thoại.
 * Dùng <dialog> để có sẵn giữ focus và đóng bằng Esc / nút Back của Android.
 */
export function Sheet({
  title,
  onClose,
  full = false,
  footer,
  children,
}: {
  title: string;
  onClose: () => void;
  full?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const size = full ? "h-dvh max-h-dvh sm:h-auto sm:max-h-[85dvh] sm:rounded-2xl" : "mb-0 max-h-[85dvh] rounded-t-2xl sm:mb-auto sm:rounded-2xl";

  return (
    <dialog
      ref={ref}
      // Sự kiện của dialog lồng bên trong không được đóng bảng này.
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={title}
      className={`m-auto w-full max-w-md flex-col overflow-hidden bg-surface text-foreground shadow-modal backdrop:bg-black/40 open:flex ${size}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 py-1 pr-1 pl-4">
        <h2 className="line-clamp-2 py-2 text-base font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-11 shrink-0 place-items-center text-muted">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {footer && <div className="shrink-0 border-t border-border-strong p-3">{footer}</div>}
      <div className="h-[env(safe-area-inset-bottom)] shrink-0" />
    </dialog>
  );
}
