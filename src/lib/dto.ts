import { buildDocumentBrief } from "./brief";
import { estimateMinutesForSentences, filterSentencesByLevel } from "./speech";
import type {
  Database,
  DocumentDetailDTO,
  DocumentRecord,
  DocumentSummaryDTO,
  Lesson,
  LessonDetailDTO,
  LessonSummaryDTO,
  Level,
  Progress,
  PublicQuestion,
  Question,
  User,
  UserPublic,
} from "./types";

export const LESSON_DISCLAIMER =
  "Bài giảng được soạn tự động từ nội dung tài liệu của em. Các ý chính và câu hỏi đều bám theo tài liệu gốc; ví dụ do thầy tự thêm luôn được ghi rõ “Thầy tự thêm”.";

export function coverIndexFor(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 6;
}

export function toUserPublic(user: User): UserPublic {
  return {
    id: user.id,
    name: user.name,
    learnerType: user.learnerType,
    grade: user.grade,
    major: user.major,
    createdAt: user.createdAt,
    dailyGoal: user.dailyGoal ?? 2,
    usage: user.usage,
  };
}

export function getDocumentLessons(db: Database, docId: string): Lesson[] {
  return db.lessons.filter((l) => l.documentId === docId).sort((a, b) => a.order - b.order);
}

export function getLessonQuestions(db: Database, lessonId: string): Question[] {
  return db.questions.filter((q) => q.lessonId === lessonId).sort((a, b) => a.order - b.order);
}

export function toPublicQuestion(q: Question): PublicQuestion {
  return { id: q.id, order: q.order, question: q.question, options: q.options };
}

function progressMapFor(db: Database, userId: string): Map<string, Progress> {
  const map = new Map<string, Progress>();
  for (const p of db.progress) {
    if (p.userId === userId) map.set(p.lessonId, p);
  }
  return map;
}

export function buildLessonSummary(
  db: Database,
  lesson: Lesson,
  userId: string,
  progressIndex?: Map<string, Progress>,
): LessonSummaryDTO {
  const p = (progressIndex ?? progressMapFor(db, userId)).get(lesson.id);
  const questionCount = db.questions.filter((q) => q.lessonId === lesson.id).length;
  return {
    id: lesson.id,
    documentId: lesson.documentId,
    order: lesson.order,
    title: lesson.title,
    summary: lesson.summary,
    keyPoints: lesson.keyPoints,
    pages: lesson.pages,
    estimatedMinutes: lesson.estimatedMinutes,
    sentenceCount: lesson.sentences.length,
    verification: lesson.verification,
    progress: {
      status: p?.status ?? "not_started",
      lectureCompleted: p?.lectureCompleted ?? false,
      lastSentenceIndex: p?.lastSentenceIndex ?? 0,
      quizScore: p?.quizScore ?? null,
      bestScore: p?.bestScore ?? null,
      quizTotal: p?.quizTotal ?? questionCount,
      updatedAt: p?.updatedAt ?? null,
    },
    questionCount,
  };
}

export function buildDocumentSummary(db: Database, doc: DocumentRecord): DocumentSummaryDTO {
  const lessons = getDocumentLessons(db, doc.id);
  const userId = doc.userId;
  const progressIndex = progressMapFor(db, userId);
  const completedCount = lessons.filter((l) => progressIndex.get(l.id)?.status === "completed").length;
  const totalMinutes = lessons.reduce((sum, l) => sum + l.estimatedMinutes, 0);
  const nextLesson =
    lessons.find((l) => progressIndex.get(l.id)?.status !== "completed") ?? null;
  return {
    id: doc.id,
    title: doc.title,
    fileName: doc.fileName,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    pageCount: doc.pageCount,
    status: doc.status,
    progress: doc.progress,
    processingStep: doc.processingStep,
    processingLabel: doc.processingLabel,
    errorCode: doc.errorCode ?? null,
    errorMessage: doc.errorMessage ?? null,
    language: doc.language,
    isSample: doc.isSample,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    lessonCount: lessons.length,
    completedCount,
    totalMinutes,
    nextLessonId: nextLesson?.id ?? null,
    nextLessonTitle: nextLesson?.title ?? null,
    coverIndex: coverIndexFor(doc.id),
  };
}

export function buildDocumentDetail(
  db: Database,
  userId: string,
  docId: string,
): DocumentDetailDTO | null {
  const doc = db.documents.find((d) => d.id === docId && d.userId === userId);
  if (!doc) return null;
  const summary = buildDocumentSummary(db, doc);
  const progressIndex = progressMapFor(db, userId);
  const lessons = getDocumentLessons(db, doc.id).map((l) =>
    buildLessonSummary(db, l, userId, progressIndex),
  );
  const docChunks = db.chunks.filter((c) => c.documentId === doc.id);
  const chunkCount = docChunks.length;
  const lessonCount = lessons.length;
  const progressPercent = lessonCount ? Math.round((summary.completedCount / lessonCount) * 100) : 0;
  // "Ý chính nhanh" chỉ rút từ tài liệu đã soạn xong để tránh quét tệp đang xử lý.
  const brief =
    doc.status === "ready"
      ? buildDocumentBrief(docChunks.map((c) => ({ text: c.text, page: c.page })))
      : { points: [], stats: { sourceWords: 0, sourceSentences: 0, summaryWords: 0, reductionPercent: 0 } };
  return {
    document: summary,
    lessons,
    stats: {
      lessonCount,
      completedCount: summary.completedCount,
      totalMinutes: summary.totalMinutes,
      progressPercent,
      chunkCount,
    },
    brief,
    analysis: doc.status === "ready" ? (doc.analysis ?? null) : null,
  };
}

export function buildLessonDetail(
  db: Database,
  userId: string,
  lessonId: string,
  level: Level,
): LessonDetailDTO | null {
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const doc = db.documents.find((d) => d.id === lesson.documentId && d.userId === userId);
  if (!doc) return null;
  const allLessons = getDocumentLessons(db, doc.id);
  const idx = allLessons.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? allLessons[idx - 1] : null;
  const next = idx >= 0 && idx + 1 < allLessons.length ? allLessons[idx + 1] : null;
  const sentences = filterSentencesByLevel(lesson.sentences, level);
  const questionCount = getLessonQuestions(db, lesson.id).length;
  const p = progressMapFor(db, userId).get(lesson.id);
  return {
    id: lesson.id,
    documentId: lesson.documentId,
    documentTitle: doc.title,
    order: lesson.order,
    totalLessons: allLessons.length,
    title: lesson.title,
    keyPoints: lesson.keyPoints,
    summary: lesson.summary,
    pages: lesson.pages,
    language: doc.language,
    level,
    sentenceCount: sentences.length,
    estimatedMinutes: estimateMinutesForSentences(sentences),
    verification: lesson.verification,
    sentences,
    progress: {
      status: p?.status ?? "not_started",
      lectureCompleted: p?.lectureCompleted ?? false,
      lastSentenceIndex: p?.lastSentenceIndex ?? 0,
      quizScore: p?.quizScore ?? null,
      bestScore: p?.bestScore ?? null,
      quizTotal: p?.quizTotal ?? questionCount,
    },
    prevLesson: prev ? { id: prev.id, title: prev.title } : null,
    nextLesson: next ? { id: next.id, title: next.title } : null,
    questionCount,
    disclaimer: LESSON_DISCLAIMER,
  };
}

export function progressMapForUser(db: Database, userId: string): Map<string, Progress> {
  return progressMapFor(db, userId);
}
