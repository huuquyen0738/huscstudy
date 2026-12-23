import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { listNotesForUser, toNoteDTO } from "@/lib/notes";
import { findOwnedLesson, requireProfile } from "@/lib/route-helpers";
import type { Note } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Danh sách ghi chú của em (có thể lọc theo lessonId). */
export async function GET(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const lessonId = new URL(req.url).searchParams.get("lessonId") ?? undefined;
  const notes = listNotesForUser(guard.db, guard.user, lessonId || undefined);
  return jsonOk({ notes });
}

/** Tạo ghi chú mới gắn với một câu giảng. */
export async function POST(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const lessonId = asString(body.lessonId, 120);
  const sentenceId = asString(body.sentenceId, 160);
  const text = asString(body.text, 700);
  if (text.length < 1) return jsonError(422, "VALIDATION", "Em hãy nhập nội dung ghi chú trước nhé.");
  if (text.length > 600) return jsonError(422, "VALIDATION", "Ghi chú tối đa 600 ký tự.");

  const db = getDb();
  const owned = findOwnedLesson(db, guard.user.id, lessonId);
  if (!owned) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  if (!sentenceId || !owned.lesson.sentences.some((s) => s.id === sentenceId)) {
    return jsonError(422, "VALIDATION", "Ghi chú cần gắn với một câu giảng trong bài.");
  }

  const now = new Date().toISOString();
  const note: Note = {
    id: uid("note"),
    userId: guard.user.id,
    lessonId,
    sentenceId,
    text,
    createdAt: now,
    updatedAt: now,
  };
  db.notes.push(note);
  saveDb(db);
  const dto = toNoteDTO(db, note);
  return jsonOk({ note: dto }, { status: 201 });
}
