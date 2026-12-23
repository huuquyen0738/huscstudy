import fs from "node:fs";
import path from "node:path";
import type { Database } from "./types";
import { createSeedDatabase } from "./seed";

const globalStore = globalThis as unknown as {
  __huscDb?: Database;
  __huscDbPath?: string;
};

export function getDataDir(): string {
  const dir = process.env.HUSC_DATA_DIR || path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* thư mục đã tồn tại */
  }
  return dir;
}

export function getDbPath(): string {
  return path.join(getDataDir(), "db.json");
}

export function getUploadsDir(): string {
  const dir = path.join(getDataDir(), "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getTtsCacheDir(): string {
  const dir = path.join(getDataDir(), "tts");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function writeNow(db: Database) {
  const dbPath = getDbPath();
  const tmp = `${dbPath}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, dbPath);
  } catch {
    try {
      fs.writeFileSync(dbPath, JSON.stringify(db));
    } catch {
      /* bỏ qua lỗi ghi tạm */
    }
  }
}

/** Lấy DB (khởi tạo file rỗng lần đầu; hồ sơ + tài liệu mẫu được tạo khi hoàn tất khảo sát). */
export function getDb(): Database {
  const dbPath = getDbPath();
  if (globalStore.__huscDb && globalStore.__huscDbPath === dbPath) {
    return globalStore.__huscDb;
  }
  let db: Database;
  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<Database>;
      db = {
        users: parsed.users ?? [],
        documents: parsed.documents ?? [],
        chunks: parsed.chunks ?? [],
        lessons: parsed.lessons ?? [],
        questions: parsed.questions ?? [],
        progress: parsed.progress ?? [],
        attempts: parsed.attempts ?? [],
        reviews: parsed.reviews ?? [],
        notes: parsed.notes ?? [],
        reports: parsed.reports ?? [],
      };
    } catch {
      // File hỏng: giữ bản sao để không mất dữ liệu oan rồi tạo DB mới.
      try {
        fs.copyFileSync(dbPath, `${dbPath}.corrupt.bak`);
      } catch {
        /* ignore */
      }
      db = createSeedDatabase();
      writeNow(db);
    }
  } else {
    db = createSeedDatabase();
    writeNow(db);
  }
  globalStore.__huscDb = db;
  globalStore.__huscDbPath = dbPath;
  return db;
}

/** Ghi DB xuống đĩa (đồng bộ để dữ liệu bền ngay sau request). */
export function saveDb(db?: Database): void {
  const database = db ?? globalStore.__huscDb;
  if (!database) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  writeNow(database);
}

/** Ghi trì hoãn cho cập nhật tần suất cao (tiến độ nghe, thời gian học). */
export function saveDbSoon(db?: Database): void {
  const database = db ?? globalStore.__huscDb;
  if (!database) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeNow(database);
  }, 400);
}

/** Xoá sạch dữ liệu của một hồ sơ (dùng khi người học làm lại khảo sát). */
export function removeProfileData(db: Database, userId: string): void {
  const docIds = new Set(db.documents.filter((d) => d.userId === userId).map((d) => d.id));
  const lessonIds = new Set(
    db.lessons.filter((l) => docIds.has(l.documentId)).map((l) => l.id),
  );
  for (const doc of db.documents) {
    if (doc.userId !== userId) continue;
    if (doc.filePath) {
      try {
        fs.rmSync(doc.filePath, { force: true });
      } catch {
        /* ignore */
      }
    }
  }
  db.documents = db.documents.filter((d) => d.userId !== userId);
  db.chunks = db.chunks.filter((c) => !docIds.has(c.documentId));
  db.lessons = db.lessons.filter((l) => !docIds.has(l.documentId));
  db.questions = db.questions.filter((q) => !lessonIds.has(q.lessonId));
  db.progress = db.progress.filter((p) => p.userId !== userId && !lessonIds.has(p.lessonId));
  db.attempts = db.attempts.filter((a) => a.userId !== userId && !lessonIds.has(a.lessonId));
  db.reviews = db.reviews.filter((r) => r.userId !== userId && !lessonIds.has(r.lessonId));
  db.notes = db.notes.filter((n) => n.userId !== userId && !lessonIds.has(n.lessonId));
  db.reports = db.reports.filter((r) => r.userId !== userId && !docIds.has(r.documentId));
  db.users = db.users.filter((u) => u.id !== userId);
}

export function resetDbCacheForTests(): void {
  delete globalStore.__huscDb;
  delete globalStore.__huscDbPath;
}
