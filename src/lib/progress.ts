import { getLessonQuestions } from "./dto";
import type { Database, Progress } from "./types";
import { uid } from "./utils";

/** Lấy bản ghi tiến độ của một bài học; tạo mới nếu chưa có. */
export function ensureProgress(
  db: Database,
  userId: string,
  docId: string,
  lessonId: string,
): Progress {
  const now = new Date().toISOString();
  let p = db.progress.find((x) => x.userId === userId && x.lessonId === lessonId);
  if (!p) {
    p = {
      id: uid("prg"),
      userId,
      documentId: docId,
      lessonId,
      status: "in_progress",
      lectureCompleted: false,
      lastSentenceIndex: 0,
      quizScore: null,
      bestScore: null,
      quizTotal: getLessonQuestions(db, lessonId).length,
      studySeconds: 0,
      updatedAt: now,
    };
    db.progress.push(p);
  }
  return p;
}
