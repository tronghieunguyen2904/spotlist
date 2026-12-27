import { fail, withErrors } from "@/lib/api";
import { db } from "@/lib/db";
import { parseNote } from "@/lib/note-input";
import { toDto } from "@/lib/places";

type Ctx = RouteContext<"/api/places/[id]">;

async function findPlace(ctx: Ctx) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
  return db.place.findUnique({ where: { id }, include: { note: true } });
}

/** Lưu quán hoặc sửa ghi chú. */
export const PUT = withErrors<Ctx>(async (req, ctx) => {
  const place = await findPlace(ctx);
  if (!place) return fail("Không tìm thấy quán.", 404);
  const data = parseNote(await req.json().catch(() => null));
  const note = await db.userNote.upsert({
    where: { placeId: place.id },
    create: { placeId: place.id, ...data },
    update: data,
  });
  return Response.json(toDto({ ...place, note }));
});

/** Bỏ khỏi "Đã lưu". */
export const DELETE = withErrors<Ctx>(async (_req, ctx) => {
  const place = await findPlace(ctx);
  if (!place) return fail("Không tìm thấy quán.", 404);
  await db.userNote.deleteMany({ where: { placeId: place.id } });
  return Response.json({ ok: true });
});
