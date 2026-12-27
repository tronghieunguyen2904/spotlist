// Triển khai từ một bản chép sạch, để .env và .maps-profile (cookie đăng nhập) không bao giờ bị tải lên.
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const root = process.cwd();
const out = join(tmpdir(), "spotlist-deploy");
const skip = /^(node_modules|\.next|\.maps-profile|graphify-out|\.env(\..*)?|tsconfig\.tsbuildinfo)$/;

// Giữ lại .netlify (liên kết tới project) giữa các lần triển khai.
if (existsSync(join(out, ".netlify"))) cpSync(join(out, ".netlify"), join(root, ".netlify"), { recursive: true });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(root, out, { recursive: true, filter: (from) => !skip.test(relative(root, from).split(/[\\/]/)[0]) });

const run = (command) => execSync(command, { cwd: out, stdio: "inherit" });
run("npm ci");
if (!existsSync(join(out, ".netlify"))) run("npx --yes netlify-cli link");
run("npx --yes netlify-cli deploy --build --prod");
if (existsSync(join(out, ".netlify"))) cpSync(join(out, ".netlify"), join(root, ".netlify"), { recursive: true });
