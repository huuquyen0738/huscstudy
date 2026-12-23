import fs from "node:fs";
import { jsonError, jsonOk } from "@/lib/api";
import { getDb, saveDb } from "@/lib/db";
import { buildDocumentSummary } from "@/lib/dto";
import { isProcessingActive, startProcessing } from "@/lib/processor";
import { findOwnedDocument, requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Thử lại việc soạn bài giảng cho tài liệu bị lỗi. */
export async function POST(_req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const db = getDb();
  const doc = findOwnedDocument(db, guard.user.id, id);
  if (!doc) return jsonError(404, "NOT_FOUND", "Không tìm thấy tài liệu này.");

  if (isProcessingActive(doc.id)) {
    return jsonOk({ document: buildDocumentSummary(db, doc) });
  }
  if (!doc.filePath || !fs.existsSync(doc.filePath)) {
    return jsonError(
      409,
      "FILE_MISSING",
      "File gốc không còn trên máy chủ. Em hãy xoá tài liệu này và tải lên lại nhé.",
    );
  }
  doc.status = "processing";
  doc.progress = 5;
  doc.processingStep = 1;
  doc.processingLabel = "Đang đọc tài liệu…";
  doc.errorCode = null;
  doc.errorMessage = null;
  doc.processingStartedAt = new Date().toISOString();
  doc.updatedAt = new Date().toISOString();
  saveDb(db);
  startProcessing(doc.id);
  return jsonOk({ document: buildDocumentSummary(db, doc) });
}
