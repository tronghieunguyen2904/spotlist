import { resolve } from "node:path";
import type { Page } from "playwright";
import { parseMapsUrl } from "./maps-link";
import { ScrapeError } from "./scrape-error";
import { menuImageUrls, parseHoursRow, parsePrice, parseRating } from "./scrape-parse";
import type { Period } from "./types";

export type Scraped = {
  key: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  ratingCount: number | null;
  primaryType: string | null;
  businessStatus: string;
  mapsUrl: string;
  websiteUrl: string | null;
  priceText: string | null;
  menuImages: string[];
  /** Chỉ gồm những ngày Google cho xem. */
  days: number[];
  periods: Period[];
};

/** ID quán nằm trong URL, nếu có. */
export function placeKey(url: URL): string | null {
  const href = decodeURIComponent(url.href);
  return (
    href.match(/!19s(ChIJ[\w-]+)/)?.[1] ??
    href.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1] ??
    null
  );
}

/** Tab "Thực đơn" chỉ hiện khi hồ sơ Chrome đã đăng nhập (npm run maps:login). */
async function readMenuImages(page: Page): Promise<string[]> {
  const tab = page.getByRole("tab", { name: /thực đơn/i });
  if (!(await tab.count())) return [];
  await tab.first().click();
  // Ảnh chụp thực đơn mang nhãn "Ảnh 1/12"; ảnh món ở mục "Điểm nổi bật" thì không lấy.
  const photos = page.locator("button[aria-label^='Ảnh '][aria-label*='/']");
  await photos.first().waitFor({ timeout: 8000 });
  const sources = new Map<string, string>();
  // Băng ảnh chỉ dựng vài ảnh đang thấy, nên phải lật bằng nút mũi tên tới hết.
  for (let turn = 0; turn < 20; turn++) {
    await page.waitForTimeout(700);
    const seen = await photos.evaluateAll((buttons) =>
      buttons.map((button) => {
        const styled = [button, ...button.querySelectorAll("[style*='background-image']")] as HTMLElement[];
        const background = styled.map((el) => el.style.backgroundImage.match(/url\("?(.*?)"?\)/)?.[1]).find(Boolean);
        return [button.getAttribute("aria-label") ?? "", button.querySelector("img")?.src || background || ""];
      }),
    );
    for (const [label, source] of seen) if (source) sources.set(label, source);
    const total = Number(seen[0]?.[0].split("/")[1] ?? 0);
    if (sources.size >= total) break;
    // Mũi tên chỉ ăn khi bấm chuột thật (click bằng script không có tác dụng).
    await photos.first().hover();
    const moved = await page.locator("button.cPtXLb").first().click({ timeout: 3000 }).then(() => true, () => false);
    if (!moved) break;
  }
  return menuImageUrls([...sources.values()]);
}

// Một hồ sơ Chrome chỉ mở được một lần cùng lúc, nên các lần cào xếp hàng.
let queue: Promise<unknown> = Promise.resolve();

export function scrapePlace(target: URL): Promise<Scraped> {
  const result = queue.then(() => scrape(target));
  queue = result.catch(() => {});
  return result;
}

async function scrape(target: URL): Promise<Scraped> {
  const url = new URL(target);
  url.searchParams.set("hl", "vi");

  // Chỉ nạp Playwright khi thật sự cào: hosting chỉ xem không có nó.
  const { chromium } = await import("playwright");
  // Chrome thật, chạy ẩn.
  const browser = await chromium
    .launchPersistentContext(resolve(".maps-profile"), {
      channel: "chrome",
      headless: true,
      locale: "vi-VN",
      viewport: { width: 1280, height: 900 },
    })
    .catch((error: Error) => {
      console.error(error);
      throw new ScrapeError("Không mở được Chrome. Hãy đóng cửa sổ đăng nhập (maps:login) rồi thử lại.");
    });
  try {
    const page = browser.pages()[0] ?? (await browser.newPage());
    // Chrome ẩn tự xưng là "HeadlessChrome" và bị Google cho xem bản hạn chế.
    const userAgent = await page.evaluate(() => navigator.userAgent);
    const session = await browser.newCDPSession(page);
    await session.send("Network.setUserAgentOverride", { userAgent: userAgent.replace("HeadlessChrome", "Chrome") });
    await page.goto(url.href, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForSelector("h1.DUwDvf", { timeout: 20_000 }).catch(() => {
      throw new ScrapeError(
        "Không đọc được trang quán. Hãy dán link của đúng một quán, hoặc thử lại sau.",
      );
    });
    // URL được Google bổ sung ID và toạ độ sau khi trang hiện.
    await page.waitForURL(/!3d-?\d/, { timeout: 8000 }).catch(() => {});
    await page.waitForSelector("table.eK4R0e", { state: "attached", timeout: 3000 }).catch(() => {});

    const raw = await page.evaluate(() => {
      const text = (s: string) => document.querySelector(s)?.textContent?.trim() || null;
      return {
        name: text("h1.DUwDvf")!,
        rating: text("div.F7nice") ?? "",
        // Khối ngay dưới tên quán: sao, số review, khoảng giá.
        header: document.querySelector<HTMLElement>("div.F7nice")?.parentElement?.parentElement?.innerText ?? "",
        category: text("button[jsaction*='category']"),
        address: document.querySelector("[data-item-id='address']")?.getAttribute("aria-label"),
        website: document.querySelector<HTMLAnchorElement>("a[data-item-id='authority']")?.href,
        rows: [...document.querySelectorAll("table.eK4R0e tr")].map((r) => r.textContent ?? ""),
        panel: document.querySelector<HTMLElement>("div[role='main']")?.innerText ?? "",
      };
    });

    const finalUrl = new URL(page.url());
    const { coords } = parseMapsUrl(finalUrl);
    const key = placeKey(finalUrl) ?? (coords && `${raw.name}@${coords.lat},${coords.lng}`);
    if (!key) throw new ScrapeError("Không xác định được quán từ link này.");

    const hours = raw.rows.flatMap((row) => parseHoursRow(row) ?? []);
    const menuImages = await readMenuImages(page).catch(() => []);
    return {
      priceText: parsePrice(raw.header),
      menuImages,
      key,
      name: raw.name,
      address: raw.address?.replace(/^Địa chỉ:\s*/, "").trim() || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      ...parseRating(raw.rating),
      primaryType: raw.category,
      businessStatus: /đóng cửa vĩnh viễn/i.test(raw.panel)
        ? "CLOSED_PERMANENTLY"
        : /tạm thời đóng cửa/i.test(raw.panel)
          ? "CLOSED_TEMPORARILY"
          : "OPERATIONAL",
      mapsUrl: finalUrl.href,
      websiteUrl: raw.website ?? null,
      days: hours.map((h) => h.day),
      periods: hours.flatMap((h) => h.periods),
    };
  } finally {
    await browser.close();
  }
}
