/**
 * Kho dữ liệu phía trình duyệt cho bản tĩnh (GitHub Pages / APK):
 * - Hồ sơ, tài liệu, bài giảng… lưu trong IndexedDB (dự phòng localStorage).
 * - Tệp gốc của tài liệu em tải lên lưu trong IndexedDB để xử lý lại khi cần.
 * Toàn bộ dữ liệu nằm trên máy của em, không gửi lên máy chủ nào.
 */
import { createSeedDatabase } from "./seed";
import type { Database } from "./types";

const IDB_NAME = "huscstudy-static";
const IDB_VERSION = 1;
const LS_DB_KEY = "huscstudy-db-v1";
const LS_PROFILE_KEY = "husc-profile-id-v1";

let dbCache: Database | null = null;
let profileCache: string | null | undefined;
let idbPromise: Promise<IDBDatabase | null> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let pendingDb: Database | null = null;
const fileCache = new Map<string, ArrayBuffer>();

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains("kv")) idb.createObjectStore("kv");
        if (!idb.objectStoreNames.contains("files")) idb.createObjectStore("files");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

async function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  const idb = await openIdb();
  if (!idb) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function idbPut(storeName: string, key: string, value: unknown): Promise<boolean> {
  const idb = await openIdb();
  if (!idb) return false;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const idb = await openIdb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

function normalizeDb(parsed: Partial<Database> | null | undefined): Database {
  const base = createSeedDatabase();
  if (!parsed) return base;
  return {
    users: Array.isArray(parsed.users) ? parsed.users : base.users,
    documents: Array.isArray(parsed.documents) ? parsed.documents : base.documents,
    chunks: Array.isArray(parsed.chunks) ? parsed.chunks : base.chunks,
    lessons: Array.isArray(parsed.lessons) ? parsed.lessons : base.lessons,
    questions: Array.isArray(parsed.questions) ? parsed.questions : base.questions,
    progress: Array.isArray(parsed.progress) ? parsed.progress : base.progress,
    attempts: Array.isArray(parsed.attempts) ? parsed.attempts : base.attempts,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : base.reviews,
    notes: Array.isArray(parsed.notes) ? parsed.notes : base.notes,
    reports: Array.isArray(parsed.reports) ? parsed.reports : base.reports,
  };
}

/** Đọc DB từ IndexedDB/localStorage (hoặc tạo DB rỗng lần đầu). */
export async function loadStaticDb(): Promise<Database> {
  if (dbCache) return dbCache;
  let loaded: unknown = await idbGet<unknown>("kv", "db");
  if (!loaded) {
    try {
      const raw = window.localStorage.getItem(LS_DB_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {
      loaded = null;
    }
  }
  dbCache = normalizeDb((loaded ?? null) as Partial<Database> | null);
  return dbCache;
}

/** Lấy DB đã nạp (đồng bộ) — chỉ gọi sau khi đã `loadStaticDb()`. */
export function getLoadedDb(): Database {
  if (!dbCache) dbCache = createSeedDatabase();
  return dbCache;
}

async function writeDbToDisk(db: Database): Promise<void> {
  const stored = await idbPut("kv", "db", db);
  if (!stored) {
    try {
      window.localStorage.setItem(LS_DB_KEY, JSON.stringify(db));
    } catch {
      /* localStorage đầy hoặc bị chặn — dữ liệu vẫn còn trong bộ nhớ phiên này */
    }
  }
}

export async function flushPersist(): Promise<void> {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  const db = pendingDb;
  pendingDb = null;
  if (db) await writeDbToDisk(db);
}

/** Lưu DB (delay=0: gần như ngay; delay>0: gộp các cập nhật nhanh như tiến độ nghe). */
export function saveStaticDb(db?: Database, delay = 0): void {
  const target = db ?? dbCache;
  if (!target) return;
  dbCache = target;
  pendingDb = target;
  if (delay <= 0) {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    void flushPersist();
    return;
  }
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void flushPersist();
  }, delay);
}

export function getProfileId(): string | null {
  if (profileCache !== undefined) return profileCache;
  try {
    profileCache = window.localStorage.getItem(LS_PROFILE_KEY) || null;
  } catch {
    profileCache = null;
  }
  return profileCache;
}

export function setProfileId(id: string | null): void {
  profileCache = id;
  try {
    if (id) window.localStorage.setItem(LS_PROFILE_KEY, id);
    else window.localStorage.removeItem(LS_PROFILE_KEY);
  } catch {
    /* bỏ qua */
  }
}

export async function putStaticFile(docId: string, bytes: ArrayBuffer): Promise<void> {
  fileCache.set(docId, bytes);
  const stored = await idbPut("files", docId, bytes);
  if (!stored) fileCache.set(docId, bytes);
}

export async function getStaticFile(docId: string): Promise<ArrayBuffer | null> {
  const cached = fileCache.get(docId);
  if (cached) return cached;
  const fromIdb = await idbGet<ArrayBuffer>("files", docId);
  if (fromIdb) {
    fileCache.set(docId, fromIdb);
    return fromIdb;
  }
  return null;
}

export async function deleteStaticFile(docId: string): Promise<void> {
  fileCache.delete(docId);
  await idbDelete("files", docId);
}

/** Gắn sự kiện lưu nốt dữ liệu khi đóng tab / ẩn trang. */
export function registerStaticFlush(): void {
  if (typeof window === "undefined") return;
  window.addEventListener("pagehide", () => {
    void flushPersist();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushPersist();
  });
}
