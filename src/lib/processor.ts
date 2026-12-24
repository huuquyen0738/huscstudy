import fs from "node:fs";
import { getDb, saveDb } from "./db";
import { extractDocument, ExtractionError, type ExtractErrorCode } from "./extract";
import { buildCourseFromPages } from "./generator";
import type { Database, DocumentRecord } from "./types";

const globalProc = globalThis as unknown as { __huscActiveProcessing?: Set<string> };

function activeSet(): Set<string> {
  if (!globalProc.__huscActiveProcessing) globalProc.__huscActiveProcessing = new Set<string>();
  return globalProc.__huscActiveProcessing;
}

export function isProcessingActive(docId: string): boolean {
  return activeSet().has(docId);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Xoá dữ liệu phái sinh của một tài liệu (chunks, bài học, câu hỏi, tiến độ, ôn tập, ghi chú, phản hồi…). */
export function removeDerivedForDocument(db: Database, docId: string): void {
  const targetDoc = db.documents.find((d) => d.id === docId);
  if (targetDoc) delete targetDoc.analysis;
  const lessonIds = new Set(db.lessons.filter((l) => l.documentId === docId).map((l) => l.id));
  db.chunks = db.chunks.filter((c) => c.documentId !== docId);
  db.lessons = db.lessons.filter((l) => l.documentId !== docId);
  db.questions = db.questions.filter((q) => !lessonIds.has(q.lessonId));
  db.progress = db.progress.filter((p) => p.documentId !== docId && !lessonIds.has(p.lessonId));
  db.attempts = db.attempts.filter((a) => !lessonIds.has(a.lessonId));
  db.reviews = db.reviews.filter((r) => !lessonIds.has(r.lessonId));
  db.notes = db.notes.filter((n) => !lessonIds.has(n.lessonId));
  db.reports = db.reports.filter((r) => r.documentId !== docId && !lessonIds.has(r.lessonId));
}

/** Xoá hẳn tài liệu cùng file gốc và toàn bộ dữ liệu liên quan. */
export function deleteDocumentCompletely(db: Database, doc: DocumentRecord): void {
  removeDerivedForDocument(db, doc.id);
  if (doc.filePath) {
    try {
      fs.rmSync(doc.filePath, { force: true });
    } catch {
      /* file có thể đã bị xoá */
    }
  }
  db.documents = db.documents.filter((d) => d.id !== doc.id);
}

function updateDoc(docId: string, patch: Partial<DocumentRecord>): boolean {
  const db = getDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return false;
  Object.assign(doc, patch, { updatedAt: new Date().toISOString() });
  saveDb(db);
  return true;
}

async function runPipeline(docId: string): Promise<void> {
  const db = getDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;

  updateDoc(docId, {
    status: "processing",
    progress: 6,
    processingStep: 1,
    processingLabel: "Đang đọc tài liệu…",
    errorCode: null,
    errorMessage: null,
    processingStartedAt: new Date().toISOString(),
  });

  try {
    await sleep(340);
    const current = getDb().documents.find((d) => d.id === docId);
    if (!current) return;
    if (!fs.existsSync(current.filePath)) {
      throw new ExtractionError(
        "INVALID_FILE",
        "Không tìm thấy file gốc trên máy chủ. Em hãy tải tài liệu lên lại nhé.",
      );
    }
    const buffer = fs.readFileSync(current.filePath);

    if (
      !updateDoc(docId, {
        progress: 18,
        processingStep: 2,
        processingLabel: "Đang trích xuất nội dung theo trang…",
      })
    ) {
      return;
    }

    const extraction = await extractDocument(buffer, current.fileType);

    if (
      !updateDoc(docId, {
        progress: 38,
        processingStep: 2,
        processingLabel: "Đang trích xuất nội dung theo trang…",
        pageCount: extraction.pageCount,
        language: extraction.language,
      })
    ) {
      return;
    }
    await sleep(420);

    // Ghi nội dung từng trang (dùng cho hỏi đáp bám tài liệu).
    const dbChunks = getDb();
    if (!dbChunks.documents.some((d) => d.id === docId)) return;
    removeDerivedForDocument(dbChunks, docId);
    const suffix = docId.replace(/^doc_/, "");
    for (const p of extraction.pages) {
      dbChunks.chunks.push({
        id: `chk_${suffix}_${p.page}`,
        documentId: docId,
        page: p.page,
        text: p.text.slice(0, 14000),
      });
    }
    saveDb(dbChunks);

    if (
      !updateDoc(docId, {
        progress: 56,
        processingStep: 3,
        processingLabel: "Đang phân tích & chia bài học…",
      })
    ) {
      return;
    }
    await sleep(520);

    if (
      !updateDoc(docId, {
        progress: 74,
        processingStep: 4,
        processingLabel: "Đang soạn lời giảng và câu hỏi…",
      })
    ) {
      return;
    }

    const course = buildCourseFromPages({
      docId,
      title: current.title,
      pages: extraction.pages,
      language: extraction.language,
    });
    if (!course.lessons.length) {
      throw new ExtractionError(
        "NO_TEXT",
        "Tài liệu quá ngắn để soạn bài giảng. Em hãy kiểm tra lại nội dung hoặc tải tài liệu khác nhé.",
      );
    }

    await sleep(460);
    const dbSave = getDb();
    if (!dbSave.documents.some((d) => d.id === docId)) return;
    for (const built of course.lessons) {
      dbSave.lessons.push(built.lesson);
      dbSave.questions.push(...built.questions);
    }
    saveDb(dbSave);

    if (
      !updateDoc(docId, {
        progress: 92,
        processingStep: 5,
        processingLabel: "Đang kiểm tra lại nội dung…",
      })
    ) {
      return;
    }
    await sleep(380);

    updateDoc(docId, {
      status: "ready",
      progress: 100,
      processingStep: 5,
      processingLabel: "Sẵn sàng",
      errorCode: null,
      errorMessage: null,
    });
  } catch (err) {
    const code: ExtractErrorCode | "PROCESSING_FAILED" =
      err instanceof ExtractionError ? err.code : "PROCESSING_FAILED";
    const message =
      err instanceof ExtractionError
        ? err.message
        : "Có lỗi xảy ra khi soạn bài giảng từ tài liệu này. Em hãy thử lại nhé.";
    const fresh = getDb();
    const target = fresh.documents.find((d) => d.id === docId);
    if (!target) return;
    removeDerivedForDocument(fresh, docId);
    target.status = "error";
    target.errorCode = code;
    target.errorMessage = message;
    target.progress = 100;
    target.processingStep = 0;
    target.processingLabel = "Không xử lý được";
    target.updatedAt = new Date().toISOString();
    saveDb(fresh);
  }
}

/** Bắt đầu (hoặc tiếp tục) xử lý tài liệu ở chế độ nền. */
export function startProcessing(docId: string): void {
  const active = activeSet();
  if (active.has(docId)) return;
  active.add(docId);
  void runPipeline(docId).finally(() => {
    activeSet().delete(docId);
  });
}

/** Sau khi máy chủ khởi động lại, tiếp tục các tài liệu còn đang xử lý dở của người học. */
export function resumeProcessingForUser(userId: string): void {
  const db = getDb();
  for (const doc of db.documents) {
    if (doc.userId === userId && doc.status === "processing" && !isProcessingActive(doc.id)) {
      startProcessing(doc.id);
    }
  }
}
