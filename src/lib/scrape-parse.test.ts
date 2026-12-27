import { describe, expect, it } from "vitest";
import { mergeHours, openState } from "./hours";
import { menuImageUrls, parseHoursRow, parsePrice, parseRating } from "./scrape-parse";

describe("parseHoursRow", () => {
  it("đọc nhiều ca và ca qua đêm", () => {
    expect(parseHoursRow("Thứ Hai10:00–14:0017:00–02:00")).toEqual({
      day: 1,
      periods: [
        { open: { day: 1, hour: 10, minute: 0 }, close: { day: 1, hour: 14, minute: 0 } },
        { open: { day: 1, hour: 17, minute: 0 }, close: { day: 2, hour: 2, minute: 0 } },
      ],
    });
  });

  it("ngày đóng cửa, mở cả ngày, định dạng lạ", () => {
    expect(parseHoursRow("Chủ NhậtĐóng cửa")).toEqual({ day: 0, periods: [] });
    expect(parseHoursRow("Thứ BảyMở cửa cả ngày")?.periods).toHaveLength(1);
    expect(parseHoursRow("Thứ Ba???")).toBeNull();
    expect(parseHoursRow("Monday8 AM")).toBeNull();
  });
});

describe("parsePrice và menuImageUrls", () => {
  it("đọc khoảng giá", () => {
    expect(parsePrice("4,9(293) • 1-100.000 ₫")).toBe("1-100.000 ₫");
    expect(parsePrice("4,0 · ₫₫")).toBe("₫₫");
    expect(parsePrice("4,0(12)")).toBeNull();
  });

  it("bỏ avatar, bỏ trùng, đổi cỡ ảnh", () => {
    expect(
      menuImageUrls([
        "https://lh3.googleusercontent.com/p/abc=w203-h152-k-no",
        "https://lh3.googleusercontent.com/p/abc=w400",
        "https://lh3.googleusercontent.com/a-/avatar=s40",
        "https://evil.com/x.jpg",
      ]),
    ).toEqual(["https://lh3.googleusercontent.com/p/abc=w1600"]);
  });
});

describe("parseRating", () => {
  it("đọc sao và số review", () => {
    expect(parseRating("4,4(1.234)")).toEqual({ rating: 4.4, ratingCount: 1234 });
    expect(parseRating("4,0")).toEqual({ rating: 4, ratingCount: null });
    expect(parseRating("")).toEqual({ rating: null, ratingCount: null });
  });
});

describe("giờ chỉ biết một phần tuần", () => {
  const sunday = parseHoursRow("Chủ Nhật08:00–21:00")!;
  const hours = mergeHours(null, { days: [0], periods: sunday.periods });
  const monday = new Date("2026-12-28T09:00:00+07:00");

  it("ngày chưa biết thì không kết luận là đóng cửa", () => {
    expect(openState(hours, 420, monday)).toBeNull();
  });

  it("gộp thêm ngày mới, giữ ngày cũ", () => {
    const row = parseHoursRow("Thứ Hai07:00–10:00")!;
    const merged = mergeHours(hours, { days: [1], periods: row.periods });
    expect(merged.days).toEqual([0, 1]);
    expect(openState(merged, 420, monday)?.open).toBe(true);
  });
});
