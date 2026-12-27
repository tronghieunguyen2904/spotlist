import { describe, expect, it } from "vitest";
import { distanceMeters } from "./geo";
import { openLabel, openState } from "./hours";
import type { Hours, Period } from "./types";

const VN = 420; // UTC+7
const period = (d1: number, h1: number, d2: number, h2: number): Period => ({
  open: { day: d1, hour: h1, minute: 0 },
  close: { day: d2, hour: h2, minute: 0 },
});
const week = (periods: Period[]): Hours => ({ days: [0, 1, 2, 3, 4, 5, 6], periods });
// 2026-12-27 là Chủ nhật.
const vnTime = (iso: string) => new Date(`${iso}+07:00`);

describe("openState", () => {
  it("tính theo giờ quán", () => {
    const hours = [period(0, 7, 0, 11)];
    expect(openState(week(hours), VN, vnTime("2026-12-27T10:30:00"))).toEqual({ open: true, closesIn: 30 });
    expect(openState(week(hours), VN, vnTime("2026-12-27T11:00:00"))).toEqual({ open: false, closesIn: null });
  });

  it("ca qua đêm từ thứ Bảy sang Chủ nhật", () => {
    const hours = [period(6, 18, 0, 2)];
    expect(openState(week(hours), VN, vnTime("2026-12-27T01:00:00"))).toEqual({ open: true, closesIn: 60 });
  });

  it("nối ca liền nhau qua nửa đêm", () => {
    const hours = [period(0, 18, 1, 0), period(1, 0, 1, 2)];
    expect(openState(week(hours), VN, vnTime("2026-12-27T23:00:00"))).toEqual({ open: true, closesIn: 180 });
  });

  it("mở 24/7 và không có dữ liệu", () => {
    expect(openState(week([{ open: { day: 0, hour: 0, minute: 0 } }]), VN)).toEqual({ open: true, closesIn: null });
    expect(openState(null, VN)).toBeNull();
  });
});

describe("openLabel", () => {
  it("ghi giờ đóng theo giờ quán", () => {
    const at = vnTime("2026-12-27T10:00:00");
    expect(openLabel(week([period(0, 7, 0, 22)]), VN, at)).toEqual({ tone: "open", text: "Đang mở · đến 22:00" });
    expect(openLabel(week([period(0, 7, 0, 11)]), VN, at)).toEqual({ tone: "soon", text: "Đóng sau 60 phút" });
    expect(openLabel(null, VN, at).tone).toBe("unknown");
  });
});

describe("distanceMeters", () => {
  it("1 độ vĩ khoảng 111 km", () => {
    expect(distanceMeters({ lat: 11, lng: 108 }, { lat: 12, lng: 108 })).toBeCloseTo(111_195, -2);
  });
});
