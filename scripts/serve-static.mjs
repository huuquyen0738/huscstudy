/**
 * Xem thử bản tĩnh trong `out/` giống cách GitHub Pages phục vụ project site:
 * https://<user>.github.io/huscstudy/... → thư mục gốc của out/.
 *
 * Cách dùng: `npm run preview:static` (mặc định cổng 4173, tiền tố /huscstudy).
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "out");
const prefix = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/huscstudy").replace(/\/+$/, "");
const port = Number(process.env.PORT ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
};

if (!fs.existsSync(outDir)) {
  console.error("Chưa có out/. Hãy chạy `npm run build:static` trước.");
  process.exit(1);
}

function safeJoin(base, requestPath) {
  const clean = decodeURIComponent(requestPath.split("?")[0]).replace(/\\/g, "/");
  const target = path.normalize(path.join(base, clean));
  if (!target.startsWith(base)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let pathname = url.pathname;
  if (!pathname.startsWith(prefix + "/") && pathname !== prefix) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Ngoài tiền tố " + prefix);
    return;
  }
  pathname = pathname.slice(prefix.length) || "/";
  if (pathname === "/") pathname = "/index.html";
  let filePath = safeJoin(outDir, pathname);
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    const withHtml = filePath + ".html";
    if (fs.existsSync(withHtml)) filePath = withHtml;
    else {
      const notFound = path.join(outDir, "404.html");
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : "404");
      return;
    }
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": TYPES[ext] ?? "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, () => {
  console.log(`Bản tĩnh: http://localhost:${port}${prefix}/`);
});
