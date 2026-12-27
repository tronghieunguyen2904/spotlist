// Tách riêng để api.ts không kéo theo Playwright (không nạp được trên hosting).
export class ScrapeError extends Error {}
