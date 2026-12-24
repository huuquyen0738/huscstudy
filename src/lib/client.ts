"use client";

import { ensureStaticApi } from "./static-client";

export class ApiClientError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const obj = (data ?? {}) as { code?: string; error?: string; message?: string };
    throw new ApiClientError(
      res.status,
      obj.code ?? obj.error ?? "REQUEST_FAILED",
      obj.message ?? "Có lỗi xảy ra, em hãy thử lại nhé.",
    );
  }
  return data as T;
}

export async function apiGet<T>(url: string, init?: RequestInit): Promise<T> {
  ensureStaticApi();
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", credentials: "same-origin", ...init });
  } catch {
    throw new ApiClientError(0, "NETWORK", "Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại nhé.");
  }
  return parseResponse<T>(res);
}

export async function apiSend<T>(
  url: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
  init?: RequestInit,
): Promise<T> {
  ensureStaticApi();
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      cache: "no-store",
      credentials: "same-origin",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...init,
    });
  } catch {
    throw new ApiClientError(0, "NETWORK", "Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại nhé.");
  }
  return parseResponse<T>(res);
}

export function errorMessage(err: unknown, fallback = "Có lỗi xảy ra, em hãy thử lại nhé."): string {
  if (err instanceof ApiClientError) return err.message || fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/* ── Sự kiện nhỏ giữa các thành phần (mở hộp thoại tải lên, làm mới huy hiệu ôn tập) ── */

const OPEN_UPLOAD_EVENT = "husc:open-upload";
const REFRESH_DUE_EVENT = "husc:refresh-due";

export function openUploadDialog(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_UPLOAD_EVENT));
}

export function onOpenUpload(handler: () => void): () => void {
  window.addEventListener(OPEN_UPLOAD_EVENT, handler);
  return () => window.removeEventListener(OPEN_UPLOAD_EVENT, handler);
}

export function requestDueRefresh(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(REFRESH_DUE_EVENT));
}

export function onDueRefresh(handler: () => void): () => void {
  window.addEventListener(REFRESH_DUE_EVENT, handler);
  return () => window.removeEventListener(REFRESH_DUE_EVENT, handler);
}

/* ── Tùy chọn giọng đọc / tốc độ yêu thích (lưu trên trình duyệt) ── */

export type PreferredVoice = "thay" | "co";

const PREFS_EVENT = "husc:prefs-change";
const PREFS_KEYS = new Set(["husc-voice", "husc-rate", "husc-level", "husc-theme"]);

function notifyPrefsChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    /* bỏ qua */
  }
}

/**
 * Theo dõi thay đổi tùy chọn lưu trên trình duyệt (giọng đọc, tốc độ, giao diện).
 * Dùng chung cho useSyncExternalStore để đọc localStorage an toàn khi hydration.
 */
export function subscribePrefs(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || PREFS_KEYS.has(e.key)) listener();
  };
  window.addEventListener(PREFS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PREFS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getPreferredVoice(): PreferredVoice {
  if (typeof window === "undefined") return "thay";
  try {
    return window.localStorage.getItem("husc-voice") === "co" ? "co" : "thay";
  } catch {
    return "thay";
  }
}

export function setPreferredVoice(voice: PreferredVoice): void {
  try {
    window.localStorage.setItem("husc-voice", voice);
  } catch {
    /* trình duyệt chặn lưu trữ */
  }
  notifyPrefsChange();
}

export function getPreferredRate(): number {
  if (typeof window === "undefined") return 1;
  try {
    const n = Number(window.localStorage.getItem("husc-rate"));
    return [0.8, 1, 1.15, 1.3].includes(n) ? n : 1;
  } catch {
    return 1;
  }
}

export function setPreferredRate(rate: number): void {
  try {
    window.localStorage.setItem("husc-rate", String(rate));
  } catch {
    /* bỏ qua */
  }
  notifyPrefsChange();
}
