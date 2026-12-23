import { asNumber, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { ensureProgress } from "@/lib/progress";
import { findOwnedLesson, requireProfile } from "@/lib/route-helpers";
import { clamp } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Lưu tiến độ nghe giảng: vị trí câu đang học, thời gian học, đánh dấu nghe xong.
 * Được gọi định kỳ trong lúc phát bài giảng nên chỉ ghi đĩa trì hoãn nhẹ.
 */
export async function POST(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const db = getDb();
  const owned = findOwnedLesson(db, guard.user.id, id);
  if (!owned) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  const { lesson, doc } = owned;

  const p = ensureProgress(db, guard.user.id, doc.id, lesson.id);
  const totalSentences = lesson.sentences.length;
  let changed = false;

  if (body.lastSentenceIndex !== undefined) {
    const raw = asNumber(body.lastSentenceIndex);
    if (raw !== null) {
      const next = clamp(Math.round(raw), 0, Math.max(0, totalSentences - 1));
      if (p.lastSentenceIndex !== next) {
        p.lastSentenceIndex = next;
        changed = true;
        // Nghe tiếp bài đã hoàn thành thì giữ nguyên trạng thái đã xong.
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
    saveDb(db);
  }

  return jsonOk({
    progress: {
      status: p.status,
      lectureCompleted: p.lectureCompleted,
      lastSentenceIndex: p.lastSentenceIndex,
      quizScore: p.quizScore,
      bestScore: p.bestScore,
      quizTotal: p.quizTotal,
      studySeconds: p.studySeconds,
    },
  });
}
