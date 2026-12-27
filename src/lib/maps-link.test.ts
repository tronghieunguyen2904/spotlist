import { describe, expect, it } from "vitest";
import { extractUrl, parseMapsUrl, resolveLink } from "./maps-link";

const redirect = (location: string) =>
  (async () => new Response(null, { status: 302, headers: { location } })) as typeof fetch;

describe("extractUrl", () => {
  it("lấy link trong nội dung chia sẻ", () => {
    expect(extractUrl("Quán A\nhttps://maps.app.goo.gl/abc").href).toBe("https://maps.app.goo.gl/abc");
  });

  it.each([
    "https://evil.com/maps",
    "https://google.com.evil.com/maps",
    "https://www.google.com/url?q=https://evil.com",
    "https://user@maps.app.goo.gl/abc",
    "https://maps.app.goo.gl:8080/abc",
    "không có link",
  ])("từ chối %s", (input) => {
    expect(() => extractUrl(input)).toThrow();
  });
});

describe("resolveLink", () => {
  it("theo redirect tới link đầy đủ", async () => {
    const url = await resolveLink(
      new URL("https://maps.app.goo.gl/abc"),
      redirect("https://www.google.com/maps/place/A/@11.9,108.4,17z"),
    );
    expect(url.pathname).toContain("/maps/place/A/");
  });

  it("chặn redirect ra ngoài Google", async () => {
    await expect(
      resolveLink(new URL("https://maps.app.goo.gl/abc"), redirect("http://127.0.0.1/admin")),
    ).rejects.toThrow();
  });
});

describe("parseMapsUrl", () => {
  it("ưu tiên toạ độ quán hơn tâm khung nhìn", () => {
    const url = new URL(
      "https://www.google.com/maps/place/Qu%C3%A1n+G%C3%A0/@11.90,108.40,15z/data=!3m1!8m2!3d11.9412!4d108.4383",
    );
    expect(parseMapsUrl(url)).toMatchObject({
      name: "Quán Gà",
      coords: { lat: 11.9412, lng: 108.4383 },
    });
  });

  it("đọc q= và query_place_id", () => {
    const url = new URL("https://www.google.com/maps/search/?api=1&query=Cafe&query_place_id=ChIJ123");
    expect(parseMapsUrl(url)).toMatchObject({ name: "Cafe", placeId: "ChIJ123" });
  });

  it("ghim toạ độ không có tên quán", () => {
    const url = new URL("https://www.google.com/maps?q=11.94,108.43");
    expect(parseMapsUrl(url).name).toBeUndefined();
    expect(parseMapsUrl(url).coords).toEqual({ lat: 11.94, lng: 108.43 });
  });
});
