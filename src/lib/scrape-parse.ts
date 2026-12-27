import type { Period } from "./types";

const DAY_NAMES = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** Đọc một dòng giờ mở cửa tiếng Việt, ví dụ "Thứ Hai10:00–14:0017:00–22:00". */
export function parseHoursRow(row: string): { day: number; periods: Period[] } | null {
  const text = row.trim();
  const day = DAY_NAMES.findIndex((name) => text.toLowerCase().startsWith(name.toLowerCase()));
  if (day < 0) return null;
  const at = (d: number, hour: number, minute: number) => ({ day: d % 7, hour, minute });

  if (/cả ngày|24 giờ/i.test(text)) {
    return { day, periods: [{ open: at(day, 0, 0), close: at(day + 1, 0, 0) }] };
  }
  const periods = [...text.matchAll(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/g)].map((m) => {
    const [h1, m1, h2, m2] = m.slice(1).map(Number);
    const overnight = h2 * 60 + m2 <= h1 * 60 + m1 || h2 === 24;
    return { open: at(day, h1, m1), close: at(overnight ? day + 1 : day, h2 % 24, m2) };
  });
  if (periods.length) return { day, periods };
  // Không nhận ra định dạng thì coi như không biết, không đoán là đóng cửa.
  return /đóng cửa/i.test(text) ? { day, periods: [] } : null;
}

const toNumber = (text: string) => Number(text.replace(",", "."));

/** Đọc khối đánh giá, ví dụ "4,4(1.234)". */
export function parseRating(text: string) {
  const rating = text.match(/^\s*([1-5](?:[.,]\d)?)/)?.[1];
  const count = text.match(/\(([\d.,\s]+)\)/)?.[1];
  return {
    rating: rating ? toNumber(rating) : null,
    ratingCount: count ? Number(count.replace(/\D/g, "")) : null,
  };
}

/** Khoảng giá trên trang, ví dụ "1-100.000 ₫" hoặc "₫₫". */
export function parsePrice(text: string): string | null {
  return text.match(/\d[\d.]*(?:\s*[-–]\s*\d[\d.]*)?\s*₫|₫{1,4}/)?.[0] ?? null;
}

/** Lọc ra ảnh nội dung (bỏ avatar, icon) và xin bản đủ lớn để đọc chữ. */
export function menuImageUrls(sources: string[]): string[] {
  const urls = sources.flatMap((source) => {
    if (!/^https:\/\/lh\d\.googleusercontent\.com\//.test(source) || /\/a-?\//.test(source)) return [];
    return [source.replace(/=[^=/]*$/, "=w1600")];
  });
  return [...new Set(urls)].slice(0, 30);
}
