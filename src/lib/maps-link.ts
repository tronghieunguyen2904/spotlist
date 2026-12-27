import type { LatLng } from "./types";

export class LinkError extends Error {}

export type ParsedLink = {
  placeId?: string;
  name?: string;
  coords?: LatLng;
};

const GOOGLE_HOST = /^(www\.|maps\.)?google\.(com|com\.[a-z]{2}|co\.[a-z]{2}|[a-z]{2})$/;
const MAX_HOPS = 5;

export function isAllowedUrl(url: URL): boolean {
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  const host = url.hostname;
  if (host === "maps.app.goo.gl") return true;
  if (host === "goo.gl") return url.pathname.startsWith("/maps/");
  if (!GOOGLE_HOST.test(host)) return false;
  return host.startsWith("maps.") || url.pathname.startsWith("/maps");
}

/** Lấy URL đầu tiên trong chuỗi (nội dung "Chia sẻ" thường kèm tên quán). */
export function extractUrl(input: string): URL {
  const match = input.match(/https?:\/\/\S+/);
  if (!match) throw new LinkError("Không tìm thấy link trong nội dung đã dán.");
  let url: URL;
  try {
    url = new URL(match[0]);
  } catch {
    throw new LinkError("Link không hợp lệ.");
  }
  url.protocol = "https:";
  if (!isAllowedUrl(url)) throw new LinkError("Chỉ nhận link Google Maps.");
  return url;
}

function isShortLink(url: URL) {
  return url.hostname === "maps.app.goo.gl" || url.hostname === "goo.gl";
}

/** Theo redirect của link rút gọn; mọi bước đều phải là host Google Maps (chống SSRF). */
export async function resolveLink(start: URL, fetcher: typeof fetch = fetch): Promise<URL> {
  let url = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (!isShortLink(url)) return url;
    const res = await fetcher(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    const location = res.headers.get("location");
    if (!location) throw new LinkError("Không mở được link rút gọn. Hãy dán link đầy đủ.");
    let next = new URL(location, url);
    // Trang đồng ý cookie bọc link thật trong tham số `continue`.
    if (next.hostname === "consent.google.com") {
      next = new URL(next.searchParams.get("continue") ?? "", url);
    }
    if (!isAllowedUrl(next)) throw new LinkError("Link chuyển hướng ra ngoài Google Maps.");
    url = next;
  }
  if (isShortLink(url)) throw new LinkError("Link chuyển hướng quá nhiều lần.");
  return url;
}

function toCoords(lat?: string, lng?: string): LatLng | undefined {
  const point = { lat: Number(lat), lng: Number(lng) };
  if (!lat || !lng || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) return undefined;
  return point;
}

function safeDecode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function parseMapsUrl(url: URL): ParsedLink {
  const result: ParsedLink = {};
  const href = safeDecode(url.href);
  const params = url.searchParams;

  const q = params.get("q") ?? params.get("query") ?? undefined;
  result.placeId =
    params.get("query_place_id") ?? (q?.startsWith("place_id:") ? q.slice(9) : undefined);

  const placeSegment = url.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/)?.[1];
  const segment = placeSegment && safeDecode(placeSegment.replace(/\+/g, " ")).trim();

  // !3d!4d là vị trí quán; @lat,lng chỉ là tâm khung nhìn.
  const pin = [...href.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)].at(-1);
  const view = href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const coordText = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
  const fromQuery = q?.match(coordText) ?? segment?.match(coordText);

  result.coords =
    toCoords(pin?.[1], pin?.[2]) ??
    toCoords(fromQuery?.[1], fromQuery?.[2]) ??
    toCoords(view?.[1], view?.[2]);

  const name = segment || (q?.startsWith("place_id:") ? undefined : q?.trim());
  if (name && !coordText.test(name)) result.name = name;

  return result;
}
