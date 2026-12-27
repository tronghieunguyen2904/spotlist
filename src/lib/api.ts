import { NextResponse, type NextRequest } from "next/server";
import { LinkError } from "./maps-link";
import { ScrapeError } from "./scrape-error";
import { isValidSession, SESSION_COOKIE } from "./session";

export const fail = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

/** Kiểm tra đăng nhập và đổi lỗi thành JSON cho Route Handler. */
export function withAuth<C>(handler: (req: NextRequest, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C) => {
    if (!isValidSession(req.cookies.get(SESSION_COOKIE)?.value)) {
      return fail("Chưa đăng nhập.", 401);
    }
    try {
      return await handler(req, ctx);
    } catch (error) {
      if (error instanceof LinkError) return fail(error.message, 400);
      if (error instanceof ScrapeError) return fail(error.message, 502);
      console.error(error);
      return fail("Lỗi máy chủ.", 500);
    }
  };
}
