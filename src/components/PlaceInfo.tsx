import { MapPin, Star, StickyNote } from "lucide-react";
import { formatDistance } from "@/lib/geo";
import { openLabel, type OpenLabel } from "@/lib/hours";
import type { PlaceDto } from "@/lib/types";

const TONES: Record<OpenLabel["tone"], string> = {
  open: "bg-(--success-bg) text-(--success)",
  soon: "bg-(--warning-bg) text-(--warning)",
  closed: "bg-(--error-bg) text-(--error-strong)",
  unknown: "bg-(--neutral-bg) text-(--neutral)",
};

function badge(place: PlaceDto): OpenLabel {
  if (place.businessStatus === "CLOSED_PERMANENTLY") return { tone: "closed", text: "Đã đóng cửa hẳn" };
  if (place.businessStatus === "CLOSED_TEMPORARILY") return { tone: "closed", text: "Tạm đóng cửa" };
  return openLabel(place.openingHours, place.utcOffsetMinutes);
}

export const placeTitle = (place: PlaceDto) => place.name ?? "Không tên";

export function PlaceInfo({ place, distance }: { place: PlaceDto; distance?: number }) {
  const { tone, text } = badge(place);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex h-6 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>{text}</span>
        {distance !== undefined && (
          <span className="inline-flex items-center gap-1 text-sm font-medium">
            <MapPin className="size-3.5" />
            {formatDistance(distance)}
          </span>
        )}
      </div>
      <div>
        <h2 className="line-clamp-2 text-base font-semibold">{placeTitle(place)}</h2>
        <p className="mt-1 flex items-center gap-2 text-sm">
          {place.rating !== null ? (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5" />
              {place.rating.toLocaleString("vi-VN", { minimumFractionDigits: 1 })}
              {place.ratingCount !== null && <span className="text-muted">({place.ratingCount})</span>}
            </span>
          ) : (
            <span className="text-muted">Chưa có sao</span>
          )}
          {place.priceText && <span className="whitespace-nowrap text-muted">· {place.priceText}</span>}
          {place.primaryType && <span className="truncate text-muted">· {place.primaryType}</span>}
        </p>
      </div>
      {place.note?.note && (
        <p className="flex gap-2 rounded-lg bg-background px-3 py-2 text-sm">
          <StickyNote className="mt-0.5 size-4 shrink-0 text-muted" />
          {place.note.note}
        </p>
      )}
      {!!place.note?.tags.length && (
        <div className="flex flex-wrap gap-1">
          {place.note.tags.map((tag) => (
            <span key={tag} className="rounded-md bg-background px-1.5 py-0.5 text-xs text-muted">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}
