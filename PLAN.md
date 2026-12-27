# SpotList: Kế hoạch MVP

Lập ngày 2026-12-27.

## Cập nhật 2026-12-27: bỏ Places API, chuyển sang cào

Google Maps Platform không tính phí được cho tài khoản ở Việt Nam, nên phần Places API, giá, quota và cache ở mục 2 **không còn áp dụng**.

- Lấy dữ liệu bằng Playwright, từng quán một, khi thêm quán hoặc bấm **Làm mới**. Không tự làm mới hàng loạt.
- Cào dữ liệu trái điều khoản Google; IP có thể bị chặn, giao diện đổi thì phải sửa scraper.
- Khách chưa đăng nhập chỉ thấy "chế độ hạn chế": giờ mở cửa **chỉ của hôm nay** (app gộp dần theo ngày), thường không có số review và mức giá. Sửa tay được sao, số review, giờ.
- Múi giờ mặc định là Việt Nam (UTC+7).
- Cần chạy trên máy có Google Chrome, Chrome chạy ẩn; deploy Vercel chưa làm.
- Chrome thật (chạy ẩn, User-Agent bỏ chữ Headless) lấy được giờ cả tuần mà không cần đăng nhập (thay cho dòng "chỉ của hôm nay" ở trên). Ảnh thực đơn cần đăng nhập bằng `npm run maps:login` (dùng tài khoản phụ; hồ sơ lưu ở `.maps-profile/`).
- Quét quanh tâm (Phase 2) chưa làm, cần thiết kế lại theo hướng cào.

## 0. Vấn đề và ý tưởng

Mở Google Maps khi đi du lịch hoặc đi ăn thì quá nhiều ghim, khó so sánh giờ mở cửa, đánh giá, khoảng cách và menu. SpotList hiển thị **danh sách thẻ / bảng so sánh** thay vì bản đồ.

Một ô dán link Google Maps duy nhất (link đầy đủ hoặc `maps.app.goo.gl`), hai chế độ:

1. **Lưu đơn lẻ:** dán link một quán, app lấy thông tin và lưu vào "Đã lưu" kèm ghi chú.
2. **Quét quanh tâm:** dán link khách sạn hoặc một quán, app quét bán kính 2km, bookmark quán thích vào "Đã lưu".

**Quyết định chính:** dùng Places API (New), không cào. Stack: Next.js + Postgres. Dùng cá nhân thì chi phí gần 0 đ nếu nằm trong hạn mức miễn phí.

**Lưu ý điều khoản:** Google chỉ cho lưu `place_id` lâu dài, còn lat/lng tối đa 30 ngày. Cache tên, số sao, giờ mở cửa trong database là sai điều khoản và có thể bị khoá API key.

## 1. Tính năng nên thêm

1. **Chia sẻ thẳng vào app.** Bấm "Chia sẻ" ở Google Maps là lưu luôn. PWA Share Target chạy trên Android; iPhone phải làm bằng Shortcuts.
2. **"Mở lúc tôi đến".** Chọn giờ (ví dụ 7h sáng mai) rồi lọc, thẻ hiện cảnh báo "đóng sau 30 phút".
3. **Điểm tin cậy.** 4.9 sao với 12 review không nên đứng trên 4.6 sao với 2.000 review. Công thức: `(v*R + 100*4.2) / (v + 100)`, với `R` là số sao, `v` là số review.
4. **Đổi gốc khoảng cách.** Tính từ "Tôi đang đứng" hoặc "Khách sạn", dùng haversine nên không tốn API. Đây là đường chim bay.
5. **Chuyến đi và trạng thái.** Gom theo "Đà Lạt 2027", đánh dấu muốn đi / đã đi / không quay lại.

Places API **không trả menu**. Chỉ có nút mở Google Maps hoặc website, hoặc tự dán link/ảnh menu vào ghi chú.

## 2. Giải pháp dữ liệu

| | Places API | Playwright | Hybrid |
|---|---|---|---|
| Chi phí | Miễn phí ở mức nhỏ | Tiền server, proxy | Cả hai |
| Độ ổn định | Cao | Vỡ khi Google đổi giao diện, dính captcha | Phải nuôi 2 luồng |
| Điều khoản | Hợp lệ nếu theo luật cache | Vi phạm | Vi phạm phần cào |

### Giá

Số liệu từ trang bên thứ ba, cần kiểm lại trên trang Google.

| SKU | Miễn phí/tháng | Sau đó, mỗi 1.000 |
|---|---|---|
| Nearby Search Enterprise | 1.000 | $35 |
| Place Details Enterprise | 1.000 | $20 |

Số sao, giờ mở cửa và mức giá đẩy request lên bậc Enterprise. Đặt **quota cap theo ngày** trong Cloud Console; budget alert chỉ báo, không chặn.

### Bóc link

1. Follow redirect ở server. Chỉ cho phép host Google Maps ở **mỗi bước redirect** để tránh SSRF.
2. Lấy tên từ `/place/{name}/` và toạ độ từ `!3d…!4d…`. `@lat,lng` là tâm khung nhìn, chỉ dùng khi không còn gì khác.
3. Chế độ lưu: Text Search chỉ lấy ID (tên + `locationBias`) ra `place_id`, rồi gọi Place Details. Hiện thẻ để xác nhận đúng quán.
4. Chế độ quét: chỉ cần toạ độ.

Định dạng URL Maps không được Google cam kết, nên test bằng link thật trước.

### Giới hạn 20 kết quả

Nearby Search (New) trả tối đa 20 và không phân trang.

- **Quét thường:** 3 nhóm (quán ăn, cafe, ăn vặt/bánh) × 2 kiểu xếp (`POPULARITY`, `DISTANCE`) = 6 request. Khử trùng bằng `place_id`. Được khoảng 166 lần quét miễn phí mỗi tháng.
- **Quét sâu (nút riêng):** phủ vòng 2km bằng 7 vòng bán kính 1km (1 ở tâm, 6 cách tâm 1,73km) × 3 nhóm = 21 request.
- Xin đủ field ngay trong Nearby Search, khỏi gọi Details từng quán.
- Vẫn không đảm bảo đủ 100% quán.

### Cache

| Dữ liệu | Cách giữ |
|---|---|
| `place_id`, ghi chú, tag | Vĩnh viễn |
| lat/lng | Tối đa 30 ngày |
| Tên, sao, giờ, giá | Chọn một trong hai cách dưới |

- **Đúng điều khoản:** gọi live, không lưu vào DB. Mở danh sách 50 quán tốn 50 request, tức khoảng 20 lần mỗi tháng miễn phí.
- **Cache TTL 7 ngày:** rẻ và nhanh hơn nhiều, nhưng sai điều khoản.

**Chưa chốt cách nào.** Schema bên dưới dùng được cho cả hai.

Khi hiển thị dữ liệu Places ngoài bản đồ, ghi nguồn "Google Maps".

## 3. Màn hình và database

### Màn hình (ưu tiên điện thoại, 3 tab ở đáy)

- **Đã lưu** (mặc định): thẻ quán, chip lọc *Đang mở / Gần / Sao / Tag*, nút **Chỉ đường**.
- **Thêm:** ô dán link, sau đó chọn **Lưu quán này** hoặc **Quét quanh đây**.
- **Quét:** các lần quét gần đây và kết quả, có nút bookmark.

Chạm thẻ thì mở bottom sheet: giờ cả tuần, ghi chú, link menu. Chọn 2–3 thẻ để so sánh.

### Schema

```sql
places (
  id BIGINT PK,
  google_place_id VARCHAR(255) UNIQUE NOT NULL,
  -- cache Google, xoá được
  name VARCHAR(255) NULL,
  lat DECIMAL(10,7) NULL,
  lng DECIMAL(10,7) NULL,
  rating DECIMAL(2,1) NULL,
  rating_count INT NULL,
  price_level SMALLINT NULL,
  primary_type VARCHAR(64) NULL,
  opening_hours JSON NULL,
  utc_offset_minutes SMALLINT NULL,
  business_status VARCHAR(32) NULL,
  maps_url TEXT NULL,
  fetched_at TIMESTAMP NULL
)

user_notes (
  id BIGINT PK,
  place_id BIGINT UNIQUE,          -- FK places.id
  label VARCHAR(255),              -- tên tự đặt
  note TEXT,
  tags JSON,
  status VARCHAR(10) DEFAULT 'want', -- want | visited | skip
  source VARCHAR(10),                -- manual | scan
  trip VARCHAR(100) NULL,
  menu_url TEXT NULL,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)

scans (id, center_lat, center_lng, radius_m, label, created_at)
scan_place (scan_id, place_id)
```

Quán "Đã lưu" là quán có dòng trong `user_notes`. Toạ độ trong `scans` và `places` chịu giới hạn 30 ngày nếu lấy từ Places API.

### Stack

- Next.js (App Router) + TypeScript, PWA.
- Postgres (Neon hoặc Supabase) qua Prisma.
- Route Handlers giải link rút gọn và gọi Places API; API key chỉ nằm ở server (biến môi trường, không dùng tiền tố `NEXT_PUBLIC_`).
- 6 request quét chạy song song bằng `Promise.all`, chưa cần queue.
- Lọc và lấy GPS ở Client Component.
- Deploy Vercel gói Hobby (miễn phí, dùng phi thương mại), có sẵn HTTPS cho GPS.
- Một mật khẩu đăng nhập, kiểm tra ở cả Route Handlers, để người lạ không đốt quota.

**Bẫy "đang mở":** tính theo múi giờ của quán, xử lý ca qua đêm và quán 24h. Lễ Tết giờ thực có thể khác.

## 4. Lộ trình

Số buổi tối là ước lượng cho một người code.

| Phase | Việc | Xong khi | Buổi tối |
|---|---|---|---|
| **1. Lưu và xem** | Parser link (test 10 link thật trước), Text Search + Details, `places`, `user_notes`, tab Thêm và Đã lưu, nút chỉ đường | Dán link là thấy quán trên điện thoại | 2–3 |
| **2. Quét** | Nearby Search 6 request, khử trùng, bookmark, haversine, lọc đang mở | Quét quanh khách sạn và lưu được quán | 2 |
| **3. Đánh bóng** | PWA share target, lọc theo giờ đến, điểm tin cậy, chuyến đi, quét sâu, dọn cache | Dùng thử một chuyến thật | 2–3 |

## Nguồn

- [Giá Places API (bên thứ ba)](https://www.lobstr.io/blog/google-places-api-pricing)
- [Google Maps Platform Service Specific Terms (bản 2024, nên đối chiếu bản hiện hành)](https://cloud.google.com/maps-platform/terms/maps-service-terms/index-20240522)
- [Nearby Search (New)](https://developers.google.com/maps/documentation/places/web-service/nearby-search)
- [Places SKU details](https://developers.google.com/maps/billing-and-pricing/sku-details/places)
