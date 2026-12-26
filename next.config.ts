import type { NextConfig } from "next";

/**
 * Bản máy chủ mặc định: `npm run build` + `npm run start`.
 * Bản tĩnh EduFlow cho GitHub Pages: `NEXT_PUBLIC_HUSC_STATIC=1`, `basePath=/huscstudy` (giữ đường dẫn repo cũ),
 * xuất ra thư mục `out/` (xem `npm run build:static`).
 */
const isStatic = process.env.NEXT_PUBLIC_HUSC_STATIC === "1";
const basePath = (
  process.env.NEXT_PUBLIC_BASE_PATH ?? (isStatic ? "/huscstudy" : "")
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  serverExternalPackages: ["pdfjs-dist"],
  ...(isStatic
    ? {
        output: "export" as const,
        basePath,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
