import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { toNoteDTO } from "@/lib/notes";
import { requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Sửa nội dung ghi chú. */
export async function PATCH(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const body = await readJsonBody<Record<string, unknown>>(req);
  const text = asString(body?.text, 700);
  if (text.length < 1) return jsonError(422, "VALIDATION", "Nội dung ghi chú không được để trống.");
  if (text.length > 600) return jsonError(422, "VALIDATION", "Ghi chú tối đa 600 ký tự.");

  const db = getDb();
  const note = db.notes.find((n) => n.id === id && n.userId === guard.user.id);
  if (!note) return jsonError(404, "NOT_FOUND", "Không tìm thấy ghi chú này.");
  note.text = text;
  note.updatedAt = new Date().toISOString();
  saveDb(db);
  return jsonOk({ note: toNoteDTO(db, note) });
}

/** Xoá ghi chú. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const db = getDb();
  const note = db.notes.find((n) => n.id === id && n.userId === guard.user.id);
  if (!note) return jsonError(404, "NOT_FOUND", "Không tìm thấy ghi chú này.");
  db.notes = db.notes.filter((n) => n.id !== note.id);
  saveDb(db);
  return jsonOk({ ok: true });
}
