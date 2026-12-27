import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "spotlist_session";

export function sessionToken(): string | null {
  const password = process.env.APP_PASSWORD;
  if (!password) return null;
  return createHmac("sha256", password).update("spotlist-session").digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isValidSession(value: string | undefined): boolean {
  const token = sessionToken();
  return Boolean(token && value && safeEqual(value, token));
}
