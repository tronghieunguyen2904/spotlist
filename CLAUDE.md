@AGENTS.md

# SpotList

Web app mobile-first: dán link Google Maps để lưu quán hoặc quét quanh tâm 2km, xem dạng danh sách thẻ. Kế hoạch: `PLAN.md`.

Stack: Next.js (App Router, `src/`), TypeScript, Tailwind 4, Prisma 7 + Postgres.

## Quy trình bắt buộc cho MỌI task

1. **Hỏi trước khi làm.** Nêu ngắn gọn: hiểu yêu cầu thế nào, sẽ sửa/tạo file nào, cách làm. Chờ người dùng đồng ý rồi mới sửa file, cài package hoặc chạy lệnh làm thay đổi dự án. Đọc file và tìm kiếm thì không cần hỏi. Không có ngoại lệ cho task nhỏ.
2. **Làm** đúng phạm vi đã được đồng ý. Phát sinh ngoài phạm vi thì dừng và hỏi lại.
3. **Kiểm tra:** `npm test`, `npm run lint` và `npm run typecheck`.
4. **Update graphify** trước khi báo xong:
   - Chỉ sửa code: `graphify update .` (không tốn LLM).
   - Có sửa tài liệu (`*.md`) hoặc ảnh: chạy skill `/graphify . --update`.

## Graphify

Khi `graphify-out/graph.json` đã có, trả lời câu hỏi về codebase bằng `graphify query "<câu hỏi>"`, `graphify def`, `graphify callers` trước khi đọc file.

## Quy ước

- Dữ liệu quán lấy bằng Playwright (`src/lib/scraper.ts`), không dùng Google API. Chỉ cào khi người dùng thêm quán hoặc bấm Làm mới.
- Giải link rút gọn: chỉ cho phép host Google Maps ở mỗi bước redirect (tránh SSRF).
- Client Prisma lấy từ `src/lib/db.ts`; không sửa tay `src/generated/`.
