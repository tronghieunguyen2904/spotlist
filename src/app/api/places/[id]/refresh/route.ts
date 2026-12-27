import { READONLY, READONLY_MESSAGE } from "@/lib/readonly";
import { fail, withErrors } from "@/lib/api";
import { db } from "@/lib/db";
import { extractUrl } from "@/lib/maps-link";
import { saveScraped, toDto } from "@/lib/places";
import { scrapePlace } from "@/lib/scraper";

type Ctx = RouteContext<"/api/places/[id]/refresh">;

export const maxDuration = 60;

export const POST = withErrors<Ctx>(async (_req, ctx) => {
  if (READONLY) return fail(READONLY_MESSAGE, 403);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    return fail("Không tìm thấy quán.", 404);
  }
  const place = await db.place.findUnique({ where: { id } });
  if (!place?.mapsUrl) return fail("Không tìm thấy quán.", 404);
  const scraped = await scrapePlace(extractUrl(place.mapsUrl));
  return Response.json(toDto(await saveScraped(scraped, place.googlePlaceId)));
});
