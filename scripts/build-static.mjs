/**
 * Xuất bản tĩnh cho GitHub Pages (thư mục `out/`).
 *
 * Bản tĩnh không có máy chủ Next/API routes: giao diện gọi API cục bộ trong trình duyệt
 * (`src/lib/static-api.ts`). Vì vậy khi build tĩnh, thư mục `src/app/api` được tạm cất đi
 * để Next không cố xuất các route chỉ có POST, rồi luôn được trả lại sau khi build xong.
 *
 * Cách dùng: `npm run build:static` (tùy chọn `NEXT_PUBLIC_BASE_PATH=/huscstudy`).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".api-backup");
const outDir = path.join(root, "out");

function restoreApi() {
  if (fs.existsSync(backupDir)) {
    fs.rmSync(apiDir, { recursive: true, force: true });
    fs.renameSync(backupDir, apiDir);
  }
}

if (!fs.existsSync(apiDir)) {
  console.error("Không tìm thấy src/app/api để cất tạm. Có tiến trình build khác đang chạy?");
  process.exit(1);
}

fs.rmSync(backupDir, { recursive: true, force: true });
fs.rmSync(outDir, { recursive: true, force: true });
fs.renameSync(apiDir, backupDir);

let code = 1;
try {
  const env = {
    ...process.env,
    NEXT_PUBLIC_HUSC_STATIC: "1",
    NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/huscstudy",
    NEXT_TELEMETRY_DISABLED: "1",
  };
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const res = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  code = res.status ?? 1;
  if (code === 0) {
    if (!fs.existsSync(outDir)) throw new Error("Next không tạo thư mục out/.");
    fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
    console.log("\n✓ Đã xuất bản tĩnh vào out/ (basePath: " + env.NEXT_PUBLIC_BASE_PATH + ")");
  }
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  restoreApi();
}
process.exit(code);
