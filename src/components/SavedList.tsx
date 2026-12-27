"use client";

import {
  ArrowUpDown, Bookmark, Check, Clock, CloudOff, ExternalLink, MoreHorizontal, Navigation,
  RefreshCw, Star, Tag, Trash2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { request } from "@/lib/client";
import { distanceMeters } from "@/lib/geo";
import { openState } from "@/lib/hours";
import { READONLY } from "@/lib/readonly";
import type { LatLng, Note, PlaceDto } from "@/lib/types";
import { NoteForm } from "./NoteForm";
import { PlaceExtras } from "./PlaceExtras";
import { PlaceInfo, placeTitle } from "./PlaceInfo";
import { Sheet } from "./ui/Sheet";
import { card, errorBox, outlineButton, primaryButton } from "./ui/styles";

type Sort = "new" | "near" | "rating";

const SORTS: [Sort, string][] = [
  ["new", "Mới lưu"],
  ["near", "Gần tôi"],
  ["rating", "Sao cao trước"],
];

const chip =
  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const option = "flex h-11 w-full items-center justify-between rounded-lg px-3 text-sm hover:bg-item-hover";

function directionsUrl(place: PlaceDto) {
  const params = new URLSearchParams({
    api: "1",
    destination: place.lat !== null ? `${place.lat},${place.lng}` : (place.name ?? ""),
  });
  if (place.googlePlaceId.startsWith("ChIJ")) params.set("destination_place_id", place.googlePlaceId);
  return `https://www.google.com/maps/dir/?${params}`;
}

const isOpen = (p: PlaceDto) =>
  (p.businessStatus ?? "OPERATIONAL") === "OPERATIONAL" &&
  openState(p.openingHours, p.utcOffsetMinutes)?.open === true;

function Empty({ icon: Icon, title, text, children }: { icon: typeof Bookmark; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={`${card} grid justify-items-center gap-3 px-6 py-12 text-center`}>
      <Icon className="size-8 text-muted" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}

export function SavedList() {
  const [places, setPlaces] = useState<PlaceDto[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [minRating, setMinRating] = useState(false);
  const [tag, setTag] = useState("");
  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [sort, setSort] = useState<Sort>("new");
  const [picker, setPicker] = useState<"sort" | "tag" | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    request<PlaceDto[]>("/api/places").then(setPlaces, (e: Error) => setLoadError(e.message));
  }, []);
  useEffect(load, [load]);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const replace = (next: PlaceDto) =>
    setPlaces((list) => list?.map((p) => (p.id === next.id ? next : p)) ?? null);

  const openSheet = (id: number | null) => {
    setOpenId(id);
    setConfirming(false);
    setError("");
  };

  const save = (id: number, note: Note) =>
    run(async () => {
      replace(await request<PlaceDto>(`/api/places/${id}`, "PUT", note));
      openSheet(null);
    });

  const refresh = (id: number) =>
    run(async () => replace(await request<PlaceDto>(`/api/places/${id}/refresh`, "POST")));

  const remove = (id: number) =>
    run(async () => {
      await request(`/api/places/${id}`, "DELETE");
      setPlaces((list) => list?.filter((p) => p.id !== id) ?? null);
      openSheet(null);
    });

  function chooseSort(next: Sort) {
    setPicker(null);
    if (next !== "near") return setSort(next);
    if (!navigator.geolocation) return setError("Trình duyệt không hỗ trợ GPS.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ lat: coords.latitude, lng: coords.longitude });
        setSort("near");
      },
      () => setError("Không lấy được vị trí. Hãy cấp quyền GPS."),
    );
  }

  const distanceTo = (p: PlaceDto) =>
    origin && p.lat !== null && p.lng !== null
      ? distanceMeters(origin, { lat: p.lat, lng: p.lng })
      : undefined;

  const all = places ?? [];
  const tags = [...new Set(all.flatMap((p) => p.note?.tags ?? []))].sort();
  const shown = all.filter(
    (p) => (!onlyOpen || isOpen(p)) && (!minRating || (p.rating ?? 0) >= 4.5) && (!tag || p.note?.tags.includes(tag)),
  );
  if (sort === "near") shown.sort((a, b) => (distanceTo(a) ?? Infinity) - (distanceTo(b) ?? Infinity));
  if (sort === "rating") shown.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const current = all.find((p) => p.id === openId);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Đã lưu</h1>
          <p className="text-sm text-muted">{places ? `${all.length} quán · ${all.filter(isOpen).length} đang mở` : "Đang tải…"}</p>
        </div>
        <button type="button" className={outlineButton} aria-label="Sắp xếp" onClick={() => setPicker("sort")}>
          <ArrowUpDown className="size-4" />
        </button>
      </header>

      {all.length > 0 && (
        <div className="scrollbar-clean flex gap-2 overflow-x-auto">
          <button className={chip} aria-pressed={onlyOpen} onClick={() => setOnlyOpen(!onlyOpen)}><Clock className="size-4" />Đang mở</button>
          <button className={chip} aria-pressed={sort === "near"} onClick={() => chooseSort(sort === "near" ? "new" : "near")}><Navigation className="size-4" />Gần tôi</button>
          <button className={chip} aria-pressed={minRating} onClick={() => setMinRating(!minRating)}><Star className="size-4" />Từ 4,5</button>
          {tags.length > 0 && (
            <button className={chip} aria-pressed={!!tag} onClick={() => setPicker("tag")}><Tag className="size-4" />{tag || "Tag"}</button>
          )}
        </div>
      )}

      {error && !current && <p role="alert" className={errorBox}>{error}</p>}

      {loadError ? (
        <Empty icon={CloudOff} title="Không tải được danh sách" text={loadError}>
          <button className={primaryButton} onClick={() => { setLoadError(""); load(); }}>Thử lại</button>
        </Empty>
      ) : !places ? (
        <div className="space-y-3" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`${card} space-y-3`}>
              <div className="h-6 w-32 animate-pulse rounded-full bg-secondary" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-secondary" />
              <div className="h-11 animate-pulse rounded-xl bg-secondary" />
            </div>
          ))}
        </div>
      ) : all.length === 0 ? (
        <Empty icon={Bookmark} title="Chưa lưu quán nào" text={READONLY ? "Thêm quán trên máy ở nhà." : "Dán link Google Maps để lưu quán đầu tiên."}>
          {!READONLY && <Link href="/add" className={primaryButton}>Thêm quán</Link>}
        </Empty>
      ) : shown.length === 0 ? (
        <Empty icon={Tag} title="Không quán nào khớp" text="Thử bỏ bớt bộ lọc." />
      ) : (
        <ul className="space-y-3">
          {shown.map((place) => (
            <li key={place.id} className={`${card} space-y-3`}>
              <PlaceInfo place={place} distance={distanceTo(place)} />
              <div className="flex gap-2">
                <a className={`${primaryButton} flex-1`} href={directionsUrl(place)} target="_blank" rel="noreferrer"><Navigation className="size-4" />Chỉ đường</a>
                <button type="button" className={outlineButton} aria-label={`Chi tiết ${placeTitle(place)}`} onClick={() => openSheet(place.id)}>
                  <MoreHorizontal className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {picker && (
        <Sheet title={picker === "sort" ? "Sắp xếp" : "Lọc theo tag"} onClose={() => setPicker(null)}>
          <div>
            {(picker === "sort" ? SORTS : ([["", "Mọi tag"], ...tags.map((t) => [t, t])] as [string, string][])).map(([value, label]) => {
              const selected = picker === "sort" ? sort === value : tag === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  className={option}
                  onClick={() => {
                    if (picker === "sort") return chooseSort(value as Sort);
                    setTag(value);
                    setPicker(null);
                  }}
                >
                  {label}
                  {selected && <Check className="size-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {current && (
        <Sheet
          key={current.id}
          full
          title={placeTitle(current)}
          onClose={() => openSheet(null)}
          footer={
            <a className={`${primaryButton} h-12 w-full text-base`} href={directionsUrl(current)} target="_blank" rel="noreferrer">
              <Navigation className="size-5" />Chỉ đường
            </a>
          }
        >
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <div className="text-sm text-muted">
            {current.address && <p>{current.address}</p>}
            {current.fetchedAt && <p>Google Maps · cập nhật ngày {new Date(current.fetchedAt).toLocaleDateString("vi-VN")}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {current.mapsUrl && <a className={outlineButton} href={current.mapsUrl} target="_blank" rel="noreferrer"><ExternalLink className="size-4" />Maps</a>}
            {!READONLY && (
              <button type="button" className={outlineButton} disabled={busy} onClick={() => refresh(current.id)}>
                <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} />Làm mới
              </button>
            )}
          </div>
          <PlaceExtras place={current} />
          <NoteForm initial={current.note} busy={busy} onSave={(note) => save(current.id, note)} />
          <button
            type="button"
            disabled={busy}
            onClick={() => (confirming ? void remove(current.id) : setConfirming(true))}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-(--danger-bg) text-sm font-medium text-(--danger)"
          >
            <Trash2 className="size-4" />
            {confirming ? "Bấm lần nữa để xoá quán và ghi chú" : "Bỏ lưu"}
          </button>
        </Sheet>
      )}
    </div>
  );
}
