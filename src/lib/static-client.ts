/**
 * Bản tĩnh: chặn các lời gọi `/api/*` trong trình duyệt và xử lý bằng API cục bộ
 * (`static-api.ts`) trên dữ liệu lưu trong IndexedDB. Các URL ngoài `/api/*`
 * (AI, TTS, font…) vẫn đi qua `fetch` gốc như bình thường.
 *
 * Ở bản máy chủ (`IS_STATIC === false`), hàm này không làm gì cả.
 */
import { BASE_PATH, IS_STATIC } from "./runtime";

let installed = false;

export function ensureStaticApi(): void {
  if (installed) return;
  if (!IS_STATIC || typeof window === "undefined") return;
  if (typeof window.fetch !== "function") return;

  installed = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let rawUrl = "";
    if (typeof input === "string") rawUrl = input;
    else if (input instanceof URL) rawUrl = input.href;
    else if (typeof Request !== "undefined" && input instanceof Request) rawUrl = input.url;
    else rawUrl = String(input);

    let url: URL;
    try {
      url = new URL(rawUrl, window.location.origin);
    } catch {
      return originalFetch(input, init);
    }

    // Chỉ xử lý cùng origin và đường dẫn /api/... (có hoặc không có tiền tố basePath).
    if (url.origin !== window.location.origin) return originalFetch(input, init);
    let apiPath: string | null = null;
    if (BASE_PATH && url.pathname.startsWith(`${BASE_PATH}/api/`)) {
      apiPath = url.pathname.slice(BASE_PATH.length);
    } else if (url.pathname.startsWith("/api/")) {
      apiPath = url.pathname;
    }
    if (!apiPath) return originalFetch(input, init);

    const absolute = `${window.location.origin}${BASE_PATH}${apiPath}${url.search}`;
    let request: Request;
    try {
      if (typeof Request !== "undefined" && input instanceof Request) {
        const method = (init?.method ?? input.method ?? "GET").toUpperCase();
        const headers = new Headers(init?.headers ?? input.headers);
        let body: BodyInit | undefined;
        if (method !== "GET" && method !== "HEAD") {
          body = init?.body ?? (await input.clone().arrayBuffer());
        }
        request = new Request(absolute, { ...init, method, headers, body });
      } else {
        request = new Request(absolute, init);
      }
    } catch (err) {
      return Promise.reject(err);
    }

    try {
      const mod = await import("./static-api");
      return await mod.handleStaticApi(request, apiPath);
    } catch (err) {
      console.error("[HuscStudy static api]", err);
      return new Response(
        JSON.stringify({
          error: "INTERNAL_ERROR",
          code: "INTERNAL_ERROR",
          message: "Có lỗi xảy ra trên máy của em. Em hãy thử lại nhé.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        },
      );
    }
  };
}
