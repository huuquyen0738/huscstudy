/**
 * Cờ chế độ chạy và tiện ích môi trường dùng chung cho cả server lẫn trình duyệt.
 *
 * - `IS_STATIC`: bản tĩnh xuất ra GitHub Pages (không có máy chủ Next/API routes).
 * - `BASE_PATH`: tiền tố đường dẫn khi deploy dưới thư mục con (ví dụ `/huscstudy`).
 * - `readEnv`: đọc biến môi trường an toàn trong trình duyệt (không bao giờ ném lỗi).
 */
export const IS_STATIC = process.env.NEXT_PUBLIC_HUSC_STATIC === "1";
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

export function apiUrl(path: string): string {
  if (!BASE_PATH) return path;
  return path.startsWith("/") ? `${BASE_PATH}${path}` : `${BASE_PATH}/${path}`;
}

export function readEnv(name: string): string {
  try {
    const env = typeof process !== "undefined" ? process.env : undefined;
    if (!env) return "";
    const value = (env as Record<string, string | undefined>)[name];
    return typeof value === "string" ? value.trim() : "";
  } catch {
    return "";
  }
}
