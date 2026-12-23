import { toPublicQuestion } from "./dto";
import type { Database, TodayReviewDTO, TodayReviewsDTO } from "./types";

/**
 * Gom các câu hỏi đến hạn ôn hôm nay của một hồ sơ, kèm thống kê lịch ôn theo chu kỳ 1/3/7 ngày.
 * Dùng chung cho API `/api/reviews/today` và trang server `/on-tap`.
 */
export function buildTodayReviews(
  db: Database,
  userId: string,
  now = new Date(),
): TodayReviewsDTO {
  const nowMs = now.getTime();

  const docs = new Map(db.documents.filter((d) => d.userId === userId).map((d) => [d.id, d]));
  const lessons = new Map(db.lessons.map((l) => [l.id, l]));
  const questions = new Map(db.questions.map((q) => [q.id, q]));

  const valid = db.reviews.filter((r) => {
    if (r.userId !== userId) return false;
    const lesson = lessons.get(r.lessonId);
    if (!lesson) return false;
    if (!docs.has(lesson.documentId)) return false;
    return questions.has(r.questionId);
  });

  const due = valid
    .filter((r) => new Date(r.nextReviewAt).getTime() <= nowMs)
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());

  const reviews: TodayReviewDTO[] = [];
  for (const r of due) {
    const q = questions.get(r.questionId);
    const lesson = lessons.get(r.lessonId);
    if (!q || !lesson) continue;
    const doc = docs.get(lesson.documentId);
    if (!doc) continue;
    reviews.push({
      id: r.id,
      interval: r.interval,
      dueAt: r.nextReviewAt,
      question: toPublicQuestion(q),
      lessonTitle: lesson.title,
      documentTitle: doc.title,
    });
  }

  const schedule: TodayReviewsDTO["schedule"] = [
    { interval: 1, count: valid.filter((r) => r.interval === 1).length },
    { interval: 3, count: valid.filter((r) => r.interval === 3).length },
    { interval: 7, count: valid.filter((r) => r.interval === 7).length },
  ];

  return { reviews, totalDue: reviews.length, schedule };
}
