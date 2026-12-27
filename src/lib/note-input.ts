import type { Note, Status } from "./types";

const STATUSES: Status[] = ["want", "visited", "skip"];

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

/** Làm sạch dữ liệu ghi chú gửi lên từ client. */
export function parseNote(body: unknown): Note {
  const b = (body ?? {}) as Record<string, unknown>;
  const tags = Array.isArray(b.tags) ? b.tags : [];
  return {
    note: text(b.note, 2000),
    tags: [...new Set(tags.flatMap((t) => text(t, 40)?.toLowerCase() ?? []))].slice(0, 10),
    status: STATUSES.includes(b.status as Status) ? (b.status as Status) : "want",
  };
}
