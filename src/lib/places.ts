import type { Place, UserNote } from "@/generated/prisma/client";
import { db } from "./db";
import { mergeHours } from "./hours";
import type { Scraped } from "./scraper";
import type { Hours, PlaceDto, Status } from "./types";

/** Giờ Việt Nam. Trang Maps không cho biết múi giờ của quán. */
const UTC_OFFSET_MINUTES = 420;

export function toDto(place: Place & { note: UserNote | null }): PlaceDto {
  const { note, fetchedAt, openingHours, ...rest } = place;
  return {
    ...rest,
    openingHours: openingHours as Hours | null,
    fetchedAt: fetchedAt?.toISOString() ?? null,
    note: note && {
      note: note.note,
      tags: note.tags,
      status: note.status as Status,
    },
  };
}

/**
 * Ghi kết quả cào vào database. Trường nào cào hụt thì giữ giá trị cũ;
 * giờ mở cửa được gộp theo từng ngày.
 */
export async function saveScraped(scraped: Scraped, key = scraped.key) {
  const { days, periods, ...rest } = scraped;
  const fields: Partial<Scraped> = { ...rest };
  delete fields.key;
  const found = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length)));
  const existing = await db.place.findUnique({ where: { googlePlaceId: key } });
  const data = {
    ...found,
    ...(days.length && {
      openingHours: mergeHours(existing?.openingHours as Hours | null, { days, periods }),
    }),
    utcOffsetMinutes: UTC_OFFSET_MINUTES,
    fetchedAt: new Date(),
  };
  return db.place.upsert({
    where: { googlePlaceId: key },
    create: { googlePlaceId: key, ...data },
    update: data,
    include: { note: true },
  });
}

export async function listSaved(): Promise<PlaceDto[]> {
  const places = await db.place.findMany({
    where: { note: { isNot: null } },
    include: { note: true },
    orderBy: { note: { createdAt: "desc" } },
  });
  return places.map(toDto);
}
