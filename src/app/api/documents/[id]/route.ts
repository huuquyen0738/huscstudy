import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { buildDocumentDetail, buildDocumentSummary } from "@/lib/dto";
import { deleteDocumentCompletely, resumeProcessingForUser } from "@/lib/processor";
import { findOwnedDocument, requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Chi tiết tài liệu + lộ trình bài học (dùng cho trang tài liệu và polling). */
export async function GET(_req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  resumeProcessingForUser(guard.user.id);
  const detail = buildDocumentDetail(guard.db, guard.user.id, id);
  if (!detail) return jsonError(404, "NOT_FOUND", "Không tìm thấy tài liệu này trong thư viện của em.");
  return jsonOk(detail);
}

/** Đổi tên tài liệu. */
export async function PATCH(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const { user, db } = guard;
  const doc = findOwnedDocument(db, user.id, id);
  if (!doc) return jsonError(404, "NOT_FOUND", "Không tìm thấy tài liệu này.");
  const body = await readJsonBody<Record<string, unknown>>(req);
  const title = asString(body?.title, 160);
  if (title.length < 1) return jsonError(422, "VALIDATION", "Tên tài liệu không được để trống.");
  if (title.length > 120) return jsonError(422, "VALIDATION", "Tên tài liệu tối đa 120 ký tự.");
  doc.title = title;
  doc.updatedAt = new Date().toISOString();
  saveDb(db);
  return jsonOk({ document: buildDocumentSummary(db, doc) });
}

/** Xoá tài liệu cùng toàn bộ bài học, tiến độ, ghi chú liên quan. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const db = getDb();
  const doc = findOwnedDocument(db, guard.user.id, id);
  if (!doc) return jsonError(404, "NOT_FOUND", "Không tìm thấy tài liệu này.");
  deleteDocumentCompletely(db, doc);
  saveDb(db);
  return jsonOk({ ok: true });
}
