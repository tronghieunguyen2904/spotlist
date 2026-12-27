import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/api";
import { safeEqual, SESSION_COOKIE, sessionToken } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const password = process.env.APP_PASSWORD;
  const token = sessionToken();
  if (!password || !token) return fail("Chưa cấu hình APP_PASSWORD.", 500);
  if (typeof body?.password !== "string" || !safeEqual(body.password, password)) {
    await new Promise((r) => setTimeout(r, 800)); // làm chậm dò mật khẩu
    return fail("Sai mật khẩu.", 401);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
