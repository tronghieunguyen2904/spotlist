import { fail, withErrors } from "@/lib/api";
import { db } from "@/lib/db";
import { READONLY, READONLY_MESSAGE } from "@/lib/readonly";
import { extractUrl, resolveLink } from "@/lib/maps-link";
import { listSaved, saveScraped, toDto } from "@/lib/places";
import { placeKey, scrapePlace } from "@/lib/scraper";

export const maxDuration = 60;

export const GET = withErrors(async () => Response.json(await listSaved()));

/** Tra quán từ link và trả về bản xem trước; chưa đưa vào "Đã lưu". */
export const POST = withErrors(async (req) => {
  if (READONLY) return fail(READONLY_MESSAGE, 403);
  const body = await req.json().catch(() => null);
  if (typeof body?.link !== "string") return fail("Thiếu link.", 400);

  const url = await resolveLink(extractUrl(body.link));
  const key = placeKey(url);
  const cached =
    key && (await db.place.findUnique({ where: { googlePlaceId: key }, include: { note: true } }));
  // Bản lưu còn thiếu giá hoặc ảnh thực đơn thì cào lại.
  const complete = cached && cached.priceText && cached.menuImages.length > 0;
  if (complete) return Response.json(toDto(cached));
  const saved = await saveScraped(await scrapePlace(url), key ?? undefined);
  return Response.json(toDto(saved));
});
