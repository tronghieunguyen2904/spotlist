// Mở Chrome thường (không bị tự động hoá) với hồ sơ riêng để đăng nhập Google một lần.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const chrome = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
  .filter(Boolean)
  .map((dir) => join(dir, "Google/Chrome/Application/chrome.exe"))
  .find(existsSync);

if (!chrome) {
  console.error("Không tìm thấy Google Chrome.");
  process.exit(1);
}

console.log("Đăng nhập bằng TÀI KHOẢN PHỤ, rồi ĐÓNG hết cửa sổ Chrome này trước khi dùng app.");
spawn(chrome, [`--user-data-dir=${resolve(".maps-profile")}`, "--no-first-run", "https://accounts.google.com/ServiceLogin?continue=https://www.google.com/maps"], {
  detached: true,
  stdio: "ignore",
}).unref();
