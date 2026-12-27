import type { Hours, TimePoint } from "./types";

const DAY = 1440;
const WEEK = 7 * DAY;

export type OpenState = {
  open: boolean;
  /** Số phút còn lại trước khi đóng; null nếu mở 24/7 hoặc đang đóng. */
  closesIn: number | null;
};

/** Ngày mới cào ghi đè đúng ngày đó, các ngày khác giữ nguyên. */
export function mergeHours(old: Hours | null | undefined, next: Hours): Hours {
  const kept = old?.periods.filter((p) => !next.days.includes(p.open.day)) ?? [];
  return {
    days: [...new Set([...(old?.days ?? []), ...next.days])].sort(),
    periods: [...kept, ...next.periods],
  };
}

const minuteOfWeek = (t: TimePoint) => t.day * DAY + t.hour * 60 + t.minute;

/** Trả null khi không có dữ liệu giờ. Tính theo múi giờ của quán. */
export function openState(
  hours: Hours | null,
  utcOffsetMinutes: number | null,
  at: Date = new Date(),
): OpenState | null {
  if (!hours?.days.length || utcOffsetMinutes === null) return null;
  const { periods, days } = hours;
  if (periods.some((p) => !p.close)) return { open: true, closesIn: null };

  const local = new Date(at.getTime() + utcOffsetMinutes * 60_000);
  const now = local.getUTCDay() * DAY + local.getUTCHours() * 60 + local.getUTCMinutes();

  const ranges = periods.map((p) => {
    const start = minuteOfWeek(p.open);
    let end = minuteOfWeek(p.close!);
    if (end <= start) end += WEEK; // ca vắt từ thứ Bảy sang Chủ nhật
    return { start, end };
  });

  for (const range of ranges) {
    const t = [now, now + WEEK].find((m) => m >= range.start && m < range.end);
    if (t === undefined) continue;
    // Nối các ca liền nhau (ví dụ đóng 24:00 rồi mở lại 00:00).
    let end = range.end;
    while (end - t < WEEK) {
      const next = ranges.find((r) => r.start === end % WEEK);
      if (!next) break;
      end += next.end - next.start;
    }
    return { open: true, closesIn: end - t >= WEEK ? null : end - t };
  }
  // Hôm nay chưa biết giờ thì không kết luận là đang đóng.
  return days.includes(local.getUTCDay()) ? { open: false, closesIn: null } : null;
}

export type OpenLabel = { tone: "open" | "soon" | "closed" | "unknown"; text: string };

export function openLabel(
  hours: Hours | null,
  utcOffsetMinutes: number | null,
  at: Date = new Date(),
): OpenLabel {
  const state = openState(hours, utcOffsetMinutes, at);
  if (!state) return { tone: "unknown", text: "Không rõ giờ hôm nay" };
  if (!state.open) return { tone: "closed", text: "Đang đóng" };
  if (state.closesIn === null) return { tone: "open", text: "Mở 24 giờ" };
  if (state.closesIn <= 60) return { tone: "soon", text: `Đóng sau ${state.closesIn} phút` };
  const close = new Date(at.getTime() + (utcOffsetMinutes! + state.closesIn) * 60_000);
  const time = close.toISOString().slice(11, 16);
  return { tone: "open", text: `Đang mở · đến ${time}` };
}
