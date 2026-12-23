import {
  getDocumentLessons,
  getLessonQuestions,
  progressMapForUser,
  toPublicQuestion,
} from "./dto";
import type { Database, QuizPayload } from "./types";

/** Dữ liệu bài kiểm tra đã ẩn đáp án — dùng chung cho API và trang /kiem-tra. */
export function buildQuizPayload(
  db: Database,
  userId: string,
  lessonId: string,
): QuizPayload | null {
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const doc = db.documents.find((d) => d.id === lesson.documentId && d.userId === userId);
  if (!doc) return null;

  const allLessons = getDocumentLessons(db, doc.id);
  const idx = allLessons.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? allLessons[idx - 1] : null;
  const next = idx >= 0 && idx + 1 < allLessons.length ? allLessons[idx + 1] : null;
  const questions = getLessonQuestions(db, lesson.id).map(toPublicQuestion);
  const p = progressMapForUser(db, userId).get(lesson.id);

  return {
    lesson: {
      id: lesson.id,
      title: lesson.title,
      documentId: doc.id,
      documentTitle: doc.title,
      order: lesson.order,
      totalLessons: allLessons.length,
      keyPoints: lesson.keyPoints,
      pages: lesson.pages,
      prevLesson: prev ? { id: prev.id, title: prev.title } : null,
      nextLesson: next ? { id: next.id, title: next.title } : null,
      progress: {
        status: p?.status ?? "not_started",
        lectureCompleted: p?.lectureCompleted ?? false,
        bestScore: p?.bestScore ?? null,
        quizScore: p?.quizScore ?? null,
        quizTotal: p?.quizTotal ?? questions.length,
      },
    },
    questions,
  };
}
