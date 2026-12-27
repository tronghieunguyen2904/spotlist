# SpotList

Lưu và so sánh quán ăn, cafe từ link Google Maps. Kế hoạch chi tiết: [PLAN.md](PLAN.md).

## Chạy local

```bash
npm install
cp .env.example .env   # rồi điền giá trị
npm run maps:login     # tuỳ chọn: đăng nhập tài khoản Google PHỤ để lấy ảnh thực đơn, xong đóng Chrome
npm run dev
```

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server |
| `npm test` | Chạy test |
| `npm run build` | Build production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run db:push` | Đẩy schema Prisma lên database |

## Đưa lên Netlify (chỉ xem)

1. `npx netlify-cli login`
2. Trên Netlify, thêm biến môi trường `DATABASE_URL`. App không có đăng nhập: ai có link đều xem, sửa, xoá được.
3. `npm run deploy:netlify`

Bản trên Netlify không thêm hay làm mới quán được; làm việc đó trên máy ở nhà, dữ liệu dùng chung database.
