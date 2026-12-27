export type TimePoint = { day: number; hour: number; minute: number };
export type Period = { open: TimePoint; close?: TimePoint };
/** `days`: những ngày (0 = Chủ Nhật) đã biết giờ. */
export type Hours = { days: number[]; periods: Period[] };
export type LatLng = { lat: number; lng: number };

export type Status = "want" | "visited" | "skip";

export type Note = {
  note: string | null;
  tags: string[];
  status: Status;
};

export type PlaceDto = {
  id: number;
  googlePlaceId: string;
  name: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  ratingCount: number | null;
  priceLevel: number | null;
  primaryType: string | null;
  openingHours: Hours | null;
  utcOffsetMinutes: number | null;
  businessStatus: string | null;
  mapsUrl: string | null;
  websiteUrl: string | null;
  priceText: string | null;
  menuImages: string[];
  fetchedAt: string | null;
  note: Note | null;
};
