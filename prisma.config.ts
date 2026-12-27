import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Fallback rỗng để `prisma generate` chạy được khi chưa có .env
    url: process.env.DATABASE_URL ?? "",
  },
});
