/**
 * API cục bộ chạy trong trình duyệt cho bản tĩnh (GitHub Pages / APK).
 *
 * Cùng đường dẫn, cùng dữ liệu trả về với các API route của bản máy chủ,
 * nhưng toàn bộ hồ sơ, bài giảng, tiến độ… nằm trong IndexedDB của em.
 * Nhờ vậy giao diện dùng chung một bộ mã cho cả hai bản.
 */
import { generateDocumentAnalysis } from "./analysis";
import { buildDocumentBrief } from "./brief";
import { DEFAULT_DAILY_GOAL, getMaxFileMb, SUPPORTED_EXTENSIONS } from "./constants";
import { buildDocumentDetail, buildDocumentSummary, buildLessonDetail, toUserPublic } from "./dto";
import { BrowserExtractionError, extractDocumentBrowser } from "./extract-browser";
import { buildCourseFromPages } from "./generator";
import { listNotesForUser, toNoteDTO } from "./notes";
import { ensureProgress } from "./progress";
import { answerFromPages, pagesFromChunks } from "./qa";
import { answerQuestionWithAi, type AskHistoryTurn } from "./qa-ai";
import { buildQuizPayload } from "./quiz";
import { buildTodayReviews } from "./reviews";
import { createSampleLibraryFor } from "./seed";
import { computeStats } from "./stats";
import * as store from "./static-store";
import { validateSurvey } from "./survey";
import { normalizeTeacherChoice } from "./teacher-address";
import { titleFromFilename } from "./text";
import type {
  Attempt,
  Database,
  DocumentAnalysisDTO,
  DocumentRecord,
  FileType,
  Lesson,
  Level,
  Note,
  Progress,
  Question,
  QuizAttemptResult,
  Report,
  User,
} from "./types";
import { addDays, clamp, todayKey, uid } from "./utils";

/* ───────────────────────────── Tiện ích phản hồi ───────────────────────────── */

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function ok(data: unknown, status = 200): Response {
  return jsonResponse(data, status);
}

function fail(status: number, code: string, message: string): Response {
  return jsonResponse({ error: code, code, message }, status);
}

function asString(value: unknown, maxLength = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (!text || !text.trim()) return {};
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* ───────────────────────────── Hồ sơ người học ───────────────────────────── */

function normalizeUsage(user: User): void {
  const today = todayKey();
  if (!user.usage || user.usage.date !== today) {
    user.usage = { date: today, docsProcessed: 0 };
  }
}

function touchUsage(user: User): void {
  normalizeUsage(user);
  user.usage.docsProcessed += 1;
}

type Guard =
  | { ok: true; user: User; db: Database }
  | { ok: false; response: Response };

async function requireProfile(): Promise<Guard> {
  const db = await store.loadStaticDb();
  const id = store.getProfileId();
  const user = id ? db.users.find((u) => u.id === id) ?? null : null;
  if (!user) {
    return {
      ok: false,
      response: fail(401, "NO_PROFILE", "Em hãy hoàn tất khảo sát ngắn trước khi bắt đầu học nhé."),
    };
  }
  resumeProcessingForUser(user.id, db);
  return { ok: true, user, db };
}

function findOwnedDocument(db: Database, userId: string, docId: string): DocumentRecord | null {
  return db.documents.find((d) => d.id === docId && d.userId === userId) ?? null;
}

function findOwnedLesson(
  db: Database,
  userId: string,
  lessonId: string,
): { lesson: Lesson; doc: DocumentRecord } | null {
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const doc = db.documents.find((d) => d.id === lesson.documentId && d.userId === userId);
  if (!doc) return null;
  return { lesson, doc };
}

/* ───────────────────────────── Xoá dữ liệu phái sinh ───────────────────────────── */

function removeDerivedForDocument(db: Database, docId: string): void {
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

function removeProfileData(db: Database, userId: string): string[] {
  const docIds = new Set(db.documents.filter((d) => d.userId === userId).map((d) => d.id));
  const lessonIds = new Set(
    db.lessons.filter((l) => docIds.has(l.documentId)).map((l) => l.id),
  );
  db.documents = db.documents.filter((d) => d.userId !== userId);
  db.chunks = db.chunks.filter((c) => !docIds.has(c.documentId));
  db.lessons = db.lessons.filter((l) => !docIds.has(l.documentId));
  db.questions = db.questions.filter((q) => !lessonIds.has(q.lessonId));
  db.progress = db.progress.filter((p) => p.userId !== userId && !lessonIds.has(p.lessonId));
  db.attempts = db.attempts.filter((a) => a.userId !== userId && !lessonIds.has(a.lessonId));
  db.reviews = db.reviews.filter((r) => r.userId !== userId && !lessonIds.has(r.lessonId));
  db.notes = db.notes.filter((n) => n.userId !== userId && !lessonIds.has(n.lessonId));
  db.reports = db.reports.filter((r) => !docIds.has(r.documentId) && r.userId !== userId);
  db.users = db.users.filter((u) => u.id !== userId);
  return [...docIds];
}

/* ───────────────────────────── Soạn bài giảng phía trình duyệt ───────────────────────────── */

const activeProcessing = new Set<string>();

function updateDoc(db: Database, docId: string, patch: Partial<DocumentRecord>): DocumentRecord | null {
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return null;
  Object.assign(doc, patch, { updatedAt: new Date().toISOString() });
  store.saveStaticDb(db, 30);
  return doc;
}

async function runPipeline(docId: string): Promise<void> {
  const db = await store.loadStaticDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;

  updateDoc(db, docId, {
    status: "processing",
    progress: 6,
    processingStep: 1,
    processingLabel: "Đang đọc tài liệu…",
    errorCode: null,
    errorMessage: null,
    processingStartedAt: new Date().toISOString(),
  });

  try {
    await sleep(180);
    const current = db.documents.find((d) => d.id === docId);
    if (!current) return;
    const bytes = await store.getStaticFile(docId);
    if (!bytes) {
      throw new BrowserExtractionError(
        "INVALID_FILE",
        "Không tìm thấy file gốc của tài liệu này trên máy. Em hãy tải tài liệu lên lại nhé.",
      );
    }

    updateDoc(db, docId, {
      progress: 18,
      processingStep: 2,
      processingLabel: "Đang trích xuất nội dung theo trang…",
    });
    await sleep(120);

    const extraction = await extractDocumentBrowser(new Uint8Array(bytes), current.fileType);

    if (!updateDoc(db, docId, {
      progress: 38,
      processingStep: 2,
      processingLabel: "Đang trích xuất nội dung theo trang…",
      pageCount: extraction.pageCount,
      language: extraction.language,
    })) return;
    await sleep(260);

    removeDerivedForDocument(db, docId);
    const suffix = docId.replace(/^doc_/, "");
    for (const p of extraction.pages) {
      db.chunks.push({
        id: `chk_${suffix}_${p.page}`,
        documentId: docId,
        page: p.page,
        text: p.text.slice(0, 14000),
      });
    }
    store.saveStaticDb(db, 30);

    updateDoc(db, docId, {
      progress: 56,
      processingStep: 3,
      processingLabel: "Đang phân tích & chia bài học…",
    });
    await sleep(320);

    updateDoc(db, docId, {
      progress: 74,
      processingStep: 4,
      processingLabel: "Đang soạn lời giảng và câu hỏi…",
    });
    await sleep(180);

    const course = buildCourseFromPages({
      docId,
      title: current.title,
      pages: extraction.pages,
      language: extraction.language,
    });
    if (!course.lessons.length) {
      throw new BrowserExtractionError(
        "NO_TEXT",
        "Tài liệu quá ngắn để soạn bài giảng. Em hãy kiểm tra lại nội dung hoặc tải tài liệu khác nhé.",
      );
    }

    await sleep(220);
    if (!db.documents.some((d) => d.id === docId)) return;
    for (const built of course.lessons) {
      db.lessons.push(built.lesson);
      db.questions.push(...built.questions);
    }
    store.saveStaticDb(db, 30);

    updateDoc(db, docId, {
      progress: 92,
      processingStep: 5,
      processingLabel: "Đang kiểm tra lại nội dung…",
    });
    await sleep(260);

    updateDoc(db, docId, {
      status: "ready",
      progress: 100,
      processingStep: 5,
      processingLabel: "Sẵn sàng",
      errorCode: null,
      errorMessage: null,
    });
    store.saveStaticDb(db, 0);
  } catch (err) {
    const code = err instanceof BrowserExtractionError ? err.code : "PROCESSING_FAILED";
    const message =
      err instanceof BrowserExtractionError
        ? err.message
        : "Có lỗi xảy ra khi soạn bài giảng từ tài liệu này. Em hãy thử lại nhé.";
    const target = db.documents.find((d) => d.id === docId);
    if (!target) return;
    removeDerivedForDocument(db, docId);
    target.status = "error";
    target.errorCode = code;
    target.errorMessage = message;
    target.progress = 100;
    target.processingStep = 0;
    target.processingLabel = "Không xử lý được";
    target.updatedAt = new Date().toISOString();
    store.saveStaticDb(db, 0);
  }
}

function startProcessing(docId: string): void {
  if (activeProcessing.has(docId)) return;
  activeProcessing.add(docId);
  void runPipeline(docId).finally(() => {
    activeProcessing.delete(docId);
  });
}

function resumeProcessingForUser(userId: string, db: Database): void {
  for (const doc of db.documents) {
    if (doc.userId === userId && doc.status === "processing" && !activeProcessing.has(doc.id)) {
      startProcessing(doc.id);
    }
  }
}

function extensionOf(name: string): FileType | null {
  const lower = name.trim().toLowerCase();
  const dot = lower.lastIndexOf(".");
  if (dot <= 0) return null;
  const ext = lower.slice(dot);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) return null;
  if (ext === ".pdf") return "pdf";
  if (ext === ".docx") return "docx";
  if (ext === ".txt") return "txt";
  if (ext === ".pptx") return "pptx";
  return null;
}

/* ───────────────────────────── Hồ sơ ───────────────────────────── */

async function handleProfile(req: Request, method: string): Promise<Response> {
  if (method === "GET") {
    const db = await store.loadStaticDb();
    const id = store.getProfileId();
    const user = id ? db.users.find((u) => u.id === id) ?? null : null;
    if (!user) return fail(401, "NO_PROFILE", "Chưa có hồ sơ.");
    return ok({ user: toUserPublic(user) });
  }

  if (method === "POST") {
    const body = await readJson(req);
    if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
    const validated = validateSurvey(body);
    if (!validated.ok) return fail(422, "VALIDATION", validated.message);
    const db = await store.loadStaticDb();
    const now = new Date().toISOString();
    const user: User = {
      id: uid("u"),
      name: validated.value.name,
      learnerType: validated.value.learnerType,
      grade: validated.value.grade,
      major: validated.value.major,
      createdAt: now,
      updatedAt: now,
      usage: { date: todayKey(), docsProcessed: 0 },
      dailyGoal: DEFAULT_DAILY_GOAL,
    };
    db.users.push(user);
    const sampleDocIds = createSampleLibraryFor(db, user.id);
    store.setProfileId(user.id);
    store.saveStaticDb(db, 0);
    return ok({ user: toUserPublic(user), sampleDocIds }, 201);
  }

  if (method === "PATCH") {
    const guard = await requireProfile();
    if (!guard.ok) return guard.response;
    const body = await readJson(req);
    if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
    const { user, db } = guard;
    const candidate: Record<string, unknown> = {
      name: body.name !== undefined ? body.name : user.name,
      learnerType: body.learnerType !== undefined ? body.learnerType : user.learnerType,
      grade: body.grade !== undefined ? body.grade : user.grade,
      major: body.major !== undefined ? body.major : user.major,
    };
    const validated = validateSurvey(candidate);
    if (!validated.ok) return fail(422, "VALIDATION", validated.message);

    const target = db.users.find((u) => u.id === user.id);
    if (!target) return fail(401, "NO_PROFILE", "Không tìm thấy hồ sơ.");
    target.name = validated.value.name;
    target.learnerType = validated.value.learnerType;
    target.grade = validated.value.grade;
    target.major = validated.value.major;
    if (body.dailyGoal !== undefined) {
      const goal = asNumber(body.dailyGoal);
      if (goal === null || goal < 1 || goal > 6) {
        return fail(422, "VALIDATION", "Mục tiêu mỗi ngày cần nằm trong khoảng 1–6 bài.");
      }
      target.dailyGoal = Math.round(goal);
    }
    target.updatedAt = new Date().toISOString();
    store.saveStaticDb(db, 0);
    return ok({ user: toUserPublic(target) });
  }

  if (method === "DELETE") {
    const db = await store.loadStaticDb();
    const id = store.getProfileId();
    const user = id ? db.users.find((u) => u.id === id) ?? null : null;
    if (!user) return fail(401, "NO_PROFILE", "Không tìm thấy hồ sơ để xoá.");
    const removedDocIds = removeProfileData(db, user.id);
    store.setProfileId(null);
    store.saveStaticDb(db, 0);
    for (const docId of removedDocIds) {
      const doc = db.documents.find((d) => d.id === docId);
      if (!doc) void store.deleteStaticFile(docId);
    }
    void Promise.all(removedDocIds.map((docId) => store.deleteStaticFile(docId)));
    return ok({ ok: true });
  }

  return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
}

/* ───────────────────────────── Tài liệu ───────────────────────────── */

async function handleDocuments(req: Request, method: string, url: URL): Promise<Response> {
  if (!url.pathname.endsWith("/documents") || url.pathname.includes("/documents/")) {
    return fail(404, "NOT_FOUND", "Không tìm thấy API.");
  }
  if (method === "GET") {
    const guard = await requireProfile();
    if (!guard.ok) return guard.response;
    const { user, db } = guard;
    const documents = db.documents
      .filter((d) => d.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((d) => buildDocumentSummary(db, d));
    normalizeUsage(user);
    return ok({ documents, usage: { ...user.usage } });
  }
  if (method === "POST") {
    const guard = await requireProfile();
    if (!guard.ok) return guard.response;
    const { user, db } = guard;

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return fail(400, "INVALID_BODY", "Không đọc được dữ liệu tải lên. Em hãy thử lại nhé.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      return fail(400, "NO_FILE", "Em hãy chọn một tệp tài liệu để tải lên nhé.");
    }

    const fileType = extensionOf(file.name || "");
    if (!fileType) {
      return fail(
        415,
        "UNSUPPORTED_TYPE",
        "Định dạng file chưa được hỗ trợ. EduFlow nhận PDF, DOCX, PPTX và TXT — em hãy kiểm tra lại đuôi file nhé.",
      );
    }
    const maxBytes = getMaxFileMb() * 1024 * 1024;
    if (file.size <= 0) return fail(400, "EMPTY_FILE", "Tệp này rỗng. Em hãy chọn tệp khác nhé.");
    if (file.size > maxBytes) {
      return fail(
        413,
        "FILE_TOO_LARGE",
        `Tệp nặng ${(file.size / 1024 / 1024).toFixed(1)} MB, vượt quá giới hạn ${getMaxFileMb()} MB. Em hãy nén hoặc tách nhỏ tài liệu nhé.`,
      );
    }

    const titleRaw = typeof form.get("title") === "string" ? String(form.get("title")) : "";
    const cleanTitle =
      titleRaw.replace(/\s+/g, " ").trim().slice(0, 120) || titleFromFilename(file.name || "Tài liệu");

    const docId = uid("doc");
    let bytes: ArrayBuffer;
    try {
      bytes = await file.arrayBuffer();
      await store.putStaticFile(docId, bytes);
    } catch {
      return fail(500, "STORAGE_ERROR", "Không lưu được tệp trên máy của em. Em hãy kiểm tra dung lượng trống rồi thử lại nhé.");
    }

    const now = new Date().toISOString();
    const doc: DocumentRecord = {
      id: docId,
      userId: user.id,
      title: cleanTitle,
      fileName: (file.name || `tai-lieu.${fileType}`).slice(0, 180),
      fileType,
      fileSize: file.size,
      filePath: "",
      pageCount: 0,
      status: "processing",
      progress: 5,
      processingStep: 1,
      processingLabel: "Đang đọc tài liệu…",
      errorCode: null,
      errorMessage: null,
      language: "vi",
      createdAt: now,
      updatedAt: now,
      processingStartedAt: now,
    };
    db.documents.push(doc);
    touchUsage(user);
    store.saveStaticDb(db, 0);
    startProcessing(docId);

    return ok(
      {
        document: buildDocumentSummary(db, doc),
        usage: { ...user.usage },
        date: todayKey(),
      },
      201,
    );
  }
  return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
}

async function handleDocumentItem(req: Request, method: string, id: string, action: string | null): Promise<Response> {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  const doc = findOwnedDocument(db, user.id, id);
  if (!doc) return fail(404, "NOT_FOUND", "Không tìm thấy tài liệu này trong thư viện của em.");

  if (action === null) {
    if (method === "GET") {
      const detail = buildDocumentDetail(db, user.id, id);
      if (!detail) return fail(404, "NOT_FOUND", "Không tìm thấy tài liệu này trong thư viện của em.");
      return ok(detail);
    }
    if (method === "PATCH") {
      const body = await readJson(req);
      const title = asString(body?.title, 160);
      if (title.length < 1) return fail(422, "VALIDATION", "Tên tài liệu không được để trống.");
      if (title.length > 120) return fail(422, "VALIDATION", "Tên tài liệu tối đa 120 ký tự.");
      doc.title = title;
      doc.updatedAt = new Date().toISOString();
      store.saveStaticDb(db, 0);
      return ok({ document: buildDocumentSummary(db, doc) });
    }
    if (method === "DELETE") {
      removeDerivedForDocument(db, doc.id);
      db.documents = db.documents.filter((d) => d.id !== doc.id);
      store.saveStaticDb(db, 0);
      void store.deleteStaticFile(doc.id);
      return ok({ ok: true });
    }
    return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
  }

  if (action === "reprocess" && method === "POST") {
    if (activeProcessing.has(doc.id)) {
      return ok({ document: buildDocumentSummary(db, doc) });
    }
    const bytes = await store.getStaticFile(doc.id);
    if (!bytes) {
      return fail(
        409,
        "FILE_MISSING",
        "File gốc không còn trên máy của em. Em hãy xoá tài liệu này và tải lên lại nhé.",
      );
    }
    doc.status = "processing";
    doc.progress = 5;
    doc.processingStep = 1;
    doc.processingLabel = "Đang đọc tài liệu…";
    doc.errorCode = null;
    doc.errorMessage = null;
    doc.processingStartedAt = new Date().toISOString();
    doc.updatedAt = new Date().toISOString();
    store.saveStaticDb(db, 0);
    startProcessing(doc.id);
    return ok({ document: buildDocumentSummary(db, doc) });
  }

  if (action === "analyze" && method === "POST") {
    if (doc.status !== "ready") {
      return fail(
        409,
        "NOT_READY",
        "Tài liệu này chưa soạn xong (hoặc đang xử lý lại). Em đợi bài giảng soạn xong rồi phân tích nhé.",
      );
    }
    if (db.chunks.every((c) => c.documentId !== doc.id)) {
      return fail(409, "NO_CONTENT", "Tài liệu này không có nội dung văn bản để phân tích.");
    }
    const body = await readJson(req);
    const force = body?.force === true;
    if (!force && doc.analysis) return ok({ analysis: doc.analysis });

    let pending = inflightAnalysis.get(doc.id);
    if (!pending) {
      pending = runAnalysis(db, doc).finally(() => {
        inflightAnalysis.delete(doc.id);
      });
      inflightAnalysis.set(doc.id, pending);
    }
    const analysis = await pending;
    return ok({ analysis });
  }

  return fail(404, "NOT_FOUND", "Không tìm thấy API.");
}

const inflightAnalysis = new Map<string, Promise<DocumentAnalysisDTO>>();

async function runAnalysis(db: Database, doc: DocumentRecord): Promise<DocumentAnalysisDTO> {
  const chunks = db.chunks
    .filter((c) => c.documentId === doc.id)
    .sort((a, b) => a.page - b.page);
  const lessons = db.lessons
    .filter((l) => l.documentId === doc.id)
    .sort((a, b) => a.order - b.order);
  const brief = buildDocumentBrief(chunks.map((c) => ({ page: c.page, text: c.text })));
  const analysis = await generateDocumentAnalysis({ doc, chunks, lessons, brief });

  const fresh = await store.loadStaticDb();
  const target = fresh.documents.find((d) => d.id === doc.id);
  if (!target) return analysis;
  if (analysis.generatedBy === "local" && target.analysis?.generatedBy === "ai") {
    return target.analysis;
  }
  target.analysis = analysis;
  store.saveStaticDb(fresh, 0);
  return analysis;
}

/* ───────────────────────────── Bài học ───────────────────────────── */

function parseLevel(raw: string | null): Level {
  return raw === "easy" || raw === "deep" ? raw : "normal";
}

function parseHistory(value: unknown): AskHistoryTurn[] {
  if (!Array.isArray(value)) return [];
  const out: AskHistoryTurn[] = [];
  for (const item of value.slice(-6)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const role = obj.role === "user" ? "user" : obj.role === "assistant" ? "assistant" : null;
    const text = asString(obj.text, 600).replace(/\s+/g, " ").trim();
    if (role && text) out.push({ role, text });
  }
  return out;
}

async function handleLesson(req: Request, method: string, id: string, action: string | null, url: URL): Promise<Response> {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;

  if (action === null && method === "GET") {
    const level = parseLevel(url.searchParams.get("level"));
    const detail = buildLessonDetail(db, user.id, id, level);
    if (!detail) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
    return ok(detail);
  }

  if (action === "quiz" && method === "GET") {
    const payload = buildQuizPayload(db, user.id, id);
    if (!payload) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
    return ok(payload);
  }

  if (action === "progress" && method === "POST") {
    const body = await readJson(req);
    if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
    const owned = findOwnedLesson(db, user.id, id);
    if (!owned) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
    const { lesson, doc } = owned;
    const p = ensureProgress(db, user.id, doc.id, lesson.id);
    const totalSentences = lesson.sentences.length;
    let changed = false;

    if (body.lastSentenceIndex !== undefined) {
      const raw = asNumber(body.lastSentenceIndex);
      if (raw !== null) {
        const next = clamp(Math.round(raw), 0, Math.max(0, totalSentences - 1));
        if (p.lastSentenceIndex !== next) {
          p.lastSentenceIndex = next;
          changed = true;
          if (p.status !== "completed") p.status = "in_progress";
        }
      }
    }
    if (body.addSeconds !== undefined) {
      const raw = asNumber(body.addSeconds);
      if (raw !== null && raw > 0) {
        p.studySeconds = (p.studySeconds || 0) + clamp(Math.round(raw), 0, 300);
        changed = true;
        if (p.status !== "completed") p.status = "in_progress";
      }
    }
    if (body.lectureCompleted === true) {
      if (!p.lectureCompleted) {
        p.lectureCompleted = true;
        changed = true;
      }
      if (p.status !== "completed") p.status = "in_progress";
    }
    if (changed) {
      p.updatedAt = new Date().toISOString();
      store.saveStaticDb(db, 350);
    }
    return ok({ progress: serializeProgress(p) });
  }

  if (action === "ask" && method === "POST") {
    const owned = findOwnedLesson(db, user.id, id);
    if (!owned) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
    const body = await readJson(req);
    const question = asString(body?.question, 400);
    if (question.length < 3) {
      return fail(422, "VALIDATION", "Em hãy nhập câu hỏi dài hơn một chút (ít nhất 3 ký tự) nhé.");
    }
    const teacher = normalizeTeacherChoice(body?.teacher);
    const roleLower = teacher === "co" ? "cô" : "thầy";
    const chunks = db.chunks
      .filter((c) => c.documentId === owned.doc.id)
      .sort((a, b) => a.page - b.page);
    if (chunks.length === 0) {
      return ok({
        answer: `Tài liệu này chưa có nội dung văn bản để ${roleLower} tra cứu. Em hãy xem lại bài giảng hoặc tải tài liệu khác nhé.`,
        pages: [],
        grounded: false,
        source: "local",
      });
    }
    const pages = pagesFromChunks(chunks);
    const history = parseHistory(body?.history);
    const aiAnswer = await answerQuestionWithAi(question, pages, {
      lang: owned.doc.language,
      lessonTitle: owned.lesson.title,
      docTitle: owned.doc.title,
      keyPoints: owned.lesson.keyPoints,
      history,
      teacher,
    });
    if (aiAnswer) return ok(aiAnswer);
    return ok(answerFromPages(question, pages, owned.doc.language, teacher));
  }

  return fail(404, "NOT_FOUND", "Không tìm thấy API.");
}

function serializeProgress(p: Progress) {
  return {
    status: p.status,
    lectureCompleted: p.lectureCompleted,
    lastSentenceIndex: p.lastSentenceIndex,
    quizScore: p.quizScore,
    bestScore: p.bestScore,
    quizTotal: p.quizTotal,
    studySeconds: p.studySeconds,
  };
}

/* ───────────────────────────── Chấm bài / ôn tập ───────────────────────────── */

async function handleAttempts(req: Request): Promise<Response> {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  const body = await readJson(req);
  if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const questionId = asString(body.questionId, 120);
  const roundId = asString(body.roundId, 100) || uid("round");
  const selectedIndex = body.selectedIndex;
  const isReview = body.isReview === true;

  if (typeof selectedIndex !== "number" || !Number.isInteger(selectedIndex)) {
    return fail(422, "VALIDATION", "Em hãy chọn một đáp án trước khi kiểm tra nhé.");
  }

  const question = db.questions.find((q) => q.id === questionId);
  if (!question) return fail(404, "NOT_FOUND", "Không tìm thấy câu hỏi này.");
  const owned = findOwnedLesson(db, user.id, question.lessonId);
  if (!owned) return fail(404, "NOT_FOUND", "Không tìm thấy câu hỏi này.");
  const { lesson, doc } = owned;
  if (selectedIndex < 0 || selectedIndex >= question.options.length) {
    return fail(422, "VALIDATION", "Đáp án em chọn không hợp lệ.");
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const correct = selectedIndex === question.answer;

  const attempt: Attempt = {
    id: uid("att"),
    userId: user.id,
    lessonId: lesson.id,
    questionId,
    roundId,
    selectedIndex,
    correct,
    isReview,
    createdAt: nowIso,
  };
  db.attempts.push(attempt);

  const result: QuizAttemptResult = {
    correct,
    correctIndex: question.answer,
    explanation: question.explanation,
    page: question.page,
    selectedIndex,
  };

  const resetReviewForQuestion = () => {
    const existing = db.reviews.find((r) => r.userId === user.id && r.questionId === questionId);
    const dueAt = addDays(now, 1).toISOString();
    if (existing) {
      existing.interval = 1;
      existing.correctStreak = 0;
      existing.nextReviewAt = dueAt;
      existing.updatedAt = nowIso;
    } else {
      db.reviews.push({
        id: uid("rev"),
        userId: user.id,
        questionId,
        lessonId: lesson.id,
        interval: 1,
        nextReviewAt: dueAt,
        correctStreak: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  };

  if (isReview) {
    const existing = db.reviews.find((r) => r.userId === user.id && r.questionId === questionId);
    if (correct) {
      if (existing) {
        if (existing.interval === 7) {
          db.reviews = db.reviews.filter((r) => r.id !== existing.id);
          result.mastered = true;
          result.nextInterval = null;
          result.scheduledReview = false;
        } else {
          const nextInterval: 1 | 3 | 7 = existing.interval === 1 ? 3 : 7;
          existing.interval = nextInterval;
          existing.correctStreak += 1;
          existing.nextReviewAt = addDays(now, nextInterval).toISOString();
          existing.updatedAt = nowIso;
          result.mastered = false;
          result.nextInterval = nextInterval;
          result.scheduledReview = true;
        }
      } else {
        result.mastered = true;
        result.nextInterval = null;
        result.scheduledReview = false;
      }
    } else {
      resetReviewForQuestion();
      result.mastered = false;
      result.nextInterval = 1;
      result.scheduledReview = true;
    }
  } else {
    if (!correct) {
      resetReviewForQuestion();
      result.scheduledReview = true;
      result.nextInterval = 1;
    }
    const p = ensureProgress(db, user.id, doc.id, lesson.id);
    const lessonQuestions = db.questions.filter((q) => q.lessonId === lesson.id);
    const total = lessonQuestions.length;
    p.quizTotal = total;
    if (p.status !== "completed") {
      p.status = "in_progress";
      p.updatedAt = nowIso;
    }
    const roundAttempts = db.attempts.filter(
      (a) =>
        a.userId === user.id &&
        a.lessonId === lesson.id &&
        a.roundId === roundId &&
        !a.isReview,
    );
    const latestByQuestion = new Map<string, Attempt>();
    for (const a of roundAttempts) latestByQuestion.set(a.questionId, a);
    const answeredCount = lessonQuestions.filter((q) => latestByQuestion.has(q.id)).length;
    if (total > 0 && answeredCount >= total) {
      const correctCount = lessonQuestions.filter((q) => latestByQuestion.get(q.id)?.correct).length;
      p.quizScore = correctCount;
      p.bestScore = p.bestScore === null ? correctCount : Math.max(p.bestScore, correctCount);
      p.status = "completed";
      p.completedAt = p.completedAt ?? nowIso;
      p.updatedAt = nowIso;
      result.roundScore = { correct: correctCount, total, completed: true };
    } else {
      const roundCorrect = [...latestByQuestion.values()].filter((a) => a.correct).length;
      result.roundScore = { correct: roundCorrect, total, completed: false };
    }
  }

  store.saveStaticDb(db, 0);
  return ok(result);
}

/* ───────────────────────────── Ghi chú / phản hồi / thống kê ───────────────────────────── */

async function handleNotes(req: Request, method: string, id: string | null): Promise<Response> {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;

  if (id === null) {
    if (method === "GET") {
      const lessonId = new URL(req.url).searchParams.get("lessonId") ?? undefined;
      const notes = listNotesForUser(db, user, lessonId || undefined);
      return ok({ notes });
    }
    if (method === "POST") {
      const body = await readJson(req);
      if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
      const lessonId = asString(body.lessonId, 120);
      const sentenceId = asString(body.sentenceId, 160);
      const text = asString(body.text, 700);
      if (text.length < 1) return fail(422, "VALIDATION", "Em hãy nhập nội dung ghi chú trước nhé.");
      if (text.length > 600) return fail(422, "VALIDATION", "Ghi chú tối đa 600 ký tự.");
      const owned = findOwnedLesson(db, user.id, lessonId);
      if (!owned) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
      if (!sentenceId || !owned.lesson.sentences.some((s) => s.id === sentenceId)) {
        return fail(422, "VALIDATION", "Ghi chú cần gắn với một câu giảng trong bài.");
      }
      const now = new Date().toISOString();
      const note: Note = {
        id: uid("note"),
        userId: user.id,
        lessonId,
        sentenceId,
        text,
        createdAt: now,
        updatedAt: now,
      };
      db.notes.push(note);
      store.saveStaticDb(db, 0);
      return ok({ note: toNoteDTO(db, note) }, 201);
    }
    return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
  }

  if (method === "PATCH") {
    const body = await readJson(req);
    const text = asString(body?.text, 700);
    if (text.length < 1) return fail(422, "VALIDATION", "Nội dung ghi chú không được để trống.");
    if (text.length > 600) return fail(422, "VALIDATION", "Ghi chú tối đa 600 ký tự.");
    const note = db.notes.find((n) => n.id === id && n.userId === user.id);
    if (!note) return fail(404, "NOT_FOUND", "Không tìm thấy ghi chú này.");
    note.text = text;
    note.updatedAt = new Date().toISOString();
    store.saveStaticDb(db, 0);
    return ok({ note: toNoteDTO(db, note) });
  }
  if (method === "DELETE") {
    const note = db.notes.find((n) => n.id === id && n.userId === user.id);
    if (!note) return fail(404, "NOT_FOUND", "Không tìm thấy ghi chú này.");
    db.notes = db.notes.filter((n) => n.id !== note.id);
    store.saveStaticDb(db, 0);
    return ok({ ok: true });
  }
  return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
}

const REPORT_REASONS = [
  "Nội dung chưa đúng với tài liệu",
  "Câu giảng khó hiểu",
  "Giọng đọc hoặc âm thanh có vấn đề",
  "Lỗi hiển thị",
  "Góp ý khác",
];

async function handleReports(req: Request): Promise<Response> {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  const body = await readJson(req);
  if (!body) return fail(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
  const lessonId = asString(body.lessonId, 120);
  const sentenceId = asString(body.sentenceId, 160);
  const reasonRaw = asString(body.reason, 80);
  const detail = asString(body.detail, 700);
  const reason = REPORT_REASONS.includes(reasonRaw) ? reasonRaw : REPORT_REASONS[REPORT_REASONS.length - 1];
  const owned = findOwnedLesson(db, user.id, lessonId);
  if (!owned) return fail(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  const sentence = owned.lesson.sentences.find((s) => s.id === sentenceId);
  if (!sentence) return fail(422, "VALIDATION", "Không tìm thấy câu giảng cần phản hồi.");
  const report: Report = {
    id: uid("rep"),
    userId: user.id,
    documentId: owned.doc.id,
    lessonId,
    sentenceId,
    sentenceText: sentence.text.slice(0, 600),
    reason,
    detail,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  db.reports.push(report);
  store.saveStaticDb(db, 0);
  return ok({ ok: true, id: report.id }, 201);
}

/* ───────────────────────────── Bộ định tuyến API tĩnh ───────────────────────────── */

export async function handleStaticApi(req: Request, apiPath: string): Promise<Response> {
  const method = req.method.toUpperCase();
  const url = new URL(req.url);
  const path = apiPath.replace(/\/+$/, "") || "/";
  const segments = path.split("/").filter(Boolean).map((s) => decodeURIComponent(s));
  // segments: ["api", ...]
  const parts = segments.slice(1);

  try {
    if (parts.length === 1 && parts[0] === "profile") return await handleProfile(req, method);
    if (parts[0] === "documents") {
      if (parts.length === 1) {
        // /api/documents — tự xử lý theo pathname gốc
        if (method === "GET" || method === "POST") {
          return await handleDocuments(req, method, {
            pathname: "/documents",
          } as URL);
        }
        return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
      }
      if (parts.length === 2) return await handleDocumentItem(req, method, parts[1], null);
      if (parts.length === 3) return await handleDocumentItem(req, method, parts[1], parts[2]);
      return fail(404, "NOT_FOUND", "Không tìm thấy API.");
    }
    if (parts[0] === "lessons") {
      if (parts.length === 2) return await handleLesson(req, method, parts[1], null, url);
      if (parts.length === 3) return await handleLesson(req, method, parts[1], parts[2], url);
      return fail(404, "NOT_FOUND", "Không tìm thấy API.");
    }
    if (parts[0] === "notes") {
      if (parts.length === 1) {
        if (method === "GET" || method === "POST") return await handleNotes(req, method, null);
        return fail(405, "METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.");
      }
      if (parts.length === 2) return await handleNotes(req, method, parts[1]);
      return fail(404, "NOT_FOUND", "Không tìm thấy API.");
    }
    if (parts.length === 1 && parts[0] === "attempts" && method === "POST") {
      return await handleAttempts(req);
    }
    if (parts.length === 1 && parts[0] === "reports" && method === "POST") {
      return await handleReports(req);
    }
    if (parts.length === 2 && parts[0] === "reviews" && parts[1] === "today" && method === "GET") {
      const guard = await requireProfile();
      if (!guard.ok) return guard.response;
      return ok(buildTodayReviews(guard.db, guard.user.id));
    }
    if (parts.length === 1 && parts[0] === "stats" && method === "GET") {
      const guard = await requireProfile();
      if (!guard.ok) return guard.response;
      const { user, db } = guard;
      const stats = computeStats(db, user);
      const fileTypes: Record<string, FileType> = {};
      for (const d of db.documents) {
        if (d.userId === user.id) fileTypes[d.id] = d.fileType;
      }
      return ok({ stats, user: toUserPublic(user), fileTypes });
    }
    return fail(404, "NOT_FOUND", "Không tìm thấy API.");
  } catch (err) {
    console.error("[EduFlow static api]", err);
    return fail(500, "INTERNAL_ERROR", "Có lỗi xảy ra trên máy của em. Em hãy thử lại nhé.");
  }
}

/** Kiểu dữ liệu trả về của /api/reviews/today (dùng chung với app-shell). */
export type { User, DocumentAnalysisDTO, Question };
