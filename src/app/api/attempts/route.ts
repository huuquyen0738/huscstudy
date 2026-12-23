import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { ensureProgress } from "@/lib/progress";
import { findOwnedLesson, requireProfile } from "@/lib/route-helpers";
import type { Attempt, QuizAttemptResult } from "@/lib/types";
import { addDays, uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Chấm một câu trả lời:
 *  - Làm bài kiểm tra (isReview = false): chấm theo vòng (roundId). Khi trả lời hết
 *    các câu trong vòng → tính điểm, đánh dấu hoàn thành bài, cập nhật điểm cao nhất.
 *  - Ôn tập (isReview = true): đúng thì nâng chu kỳ 1 → 3 → 7 ngày (hết 7 ngày coi như
 *    đã thuộc); sai thì đặt lại chu kỳ 1 ngày.
 *  - Mọi câu trả lời sai (kể cả trong bài kiểm tra) đều tạo/đặt lại lịch ôn sau 1 ngày.
 */
export async function POST(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const user = guard.user;

  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const questionId = asString(body.questionId, 120);
  const roundId = asString(body.roundId, 100) || uid("round");
  const selectedIndex = body.selectedIndex;
  const isReview = body.isReview === true;

  if (typeof selectedIndex !== "number" || !Number.isInteger(selectedIndex)) {
    return jsonError(422, "VALIDATION", "Em hãy chọn một đáp án trước khi kiểm tra nhé.");
  }

  const db = getDb();
  const question = db.questions.find((q) => q.id === questionId);
  if (!question) return jsonError(404, "NOT_FOUND", "Không tìm thấy câu hỏi này.");
  const owned = findOwnedLesson(db, user.id, question.lessonId);
  if (!owned) return jsonError(404, "NOT_FOUND", "Không tìm thấy câu hỏi này.");
  const { lesson, doc } = owned;

  if (selectedIndex < 0 || selectedIndex >= question.options.length) {
    return jsonError(422, "VALIDATION", "Đáp án em chọn không hợp lệ.");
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
    // Câu sai trong bài kiểm tra → lên lịch ôn lại sau 1 ngày.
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

  saveDb(db);
  return jsonOk(result);
}
