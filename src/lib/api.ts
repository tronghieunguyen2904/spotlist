import { NextResponse, type NextRequest } from "next/server";
import { LinkError } from "./maps-link";
import { ScrapeError } from "./scrape-error";

export const fail = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

/** Đổi lỗi thành JSON cho Route Handler. */
export function withErrors<C>(handler: (req: NextRequest, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C) => {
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
