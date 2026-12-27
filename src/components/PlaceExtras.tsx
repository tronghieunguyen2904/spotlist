"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { openState } from "@/lib/hours";
import { READONLY } from "@/lib/readonly";
import type { Period, PlaceDto } from "@/lib/types";
import { MenuViewer } from "./MenuViewer";

const DAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const time = (hour: number, minute: number) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

function dayText(periods: Period[]) {
  if (!periods.length) return "Đóng cửa";
  return periods
    .map((p) => (p.close ? `${time(p.open.hour, p.open.minute)}–${time(p.close.hour, p.close.minute)}` : "Mở 24 giờ"))
    .join(", ");
}

/** Giờ cả tuần và ảnh thực đơn. */
export function PlaceExtras({ place }: { place: PlaceDto }) {
  const [viewing, setViewing] = useState<number | null>(null);
  const hours = place.openingHours;
  const offset = place.utcOffsetMinutes ?? 420;
  const today = new Date(new Date().getTime() + offset * 60_000).getUTCDay();
  const always = openState(hours, offset)?.open && hours?.periods.some((p) => !p.close);

  const text = (day: number) =>
    always ? "Mở 24 giờ" : hours?.days.includes(day) ? dayText(hours.periods.filter((p) => p.open.day === day)) : "Chưa rõ";

  return (
    <>
      {hours && (
        <details className="group rounded-xl bg-background px-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2">
            <span className="text-muted">Hôm nay</span>
            <span className="flex-1 font-medium">{text(today)}</span>
            <ChevronDown className="size-4 text-muted group-open:rotate-180" />
          </summary>
          <dl className="space-y-1 pb-3">
          {WEEK_ORDER.map((day) => (
            <div key={day} className={`flex justify-between gap-3 ${day === today ? "font-semibold" : ""}`}>
              <dt>{DAYS[day]}</dt>
              <dd>{text(day)}</dd>
            </div>
          ))}
          </dl>
        </details>
      )}
      <div>
        <h3 className="mb-2 text-sm font-medium">Thực đơn</h3>
        {place.menuImages.length === 0 && (
          <p className="text-sm text-muted">
            {READONLY
              ? "Chưa có ảnh thực đơn."
              : "Chưa có ảnh. Bấm Làm mới; nếu vẫn không có thì quán chưa đăng thực đơn hoặc cần chạy lại npm run maps:login."}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {place.menuImages.map((src, index) => (
            <button key={src} type="button" onClick={() => setViewing(index)} aria-label={`Xem thực đơn ${index + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài, không qua bộ tối ưu của Next */}
              <img src={src.replace(/=w\d+$/, "=w400")} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg bg-background object-cover" />
            </button>
          ))}
        </div>
      </div>
      {viewing !== null && <MenuViewer images={place.menuImages} start={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
