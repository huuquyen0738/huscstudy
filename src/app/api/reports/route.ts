import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { findOwnedLesson, requireProfile } from "@/lib/route-helpers";
import type { Report } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

const REASONS = [
  "Nội dung chưa đúng với tài liệu",
  "Câu giảng khó hiểu",
  "Giọng đọc hoặc âm thanh có vấn đề",
  "Lỗi hiển thị",
  "Góp ý khác",
];

/** Gửi phản hồi về một câu giảng (lưu lại để cải thiện chất lượng). */
export async function POST(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const lessonId = asString(body.lessonId, 120);
  const sentenceId = asString(body.sentenceId, 160);
  const reasonRaw = asString(body.reason, 80);
  const detail = asString(body.detail, 700);
  const reason = REASONS.includes(reasonRaw) ? reasonRaw : REASONS[REASONS.length - 1];

  const db = getDb();
  const owned = findOwnedLesson(db, guard.user.id, lessonId);
  if (!owned) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  const sentence = owned.lesson.sentences.find((s) => s.id === sentenceId);
  if (!sentence) return jsonError(422, "VALIDATION", "Không tìm thấy câu giảng cần phản hồi.");

  const report: Report = {
    id: uid("rep"),
    userId: guard.user.id,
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
  saveDb(db);
  return jsonOk({ ok: true, id: report.id }, { status: 201 });
}
