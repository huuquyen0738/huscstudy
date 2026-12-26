import { jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { generateDocumentAnalysis } from "@/lib/analysis";
import { buildDocumentBrief } from "@/lib/brief";
import { getDb, saveDb } from "@/lib/db";
import type { Database, DocumentAnalysisDTO, DocumentRecord } from "@/lib/types";
import { findOwnedDocument, requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const globalAnalysis = globalThis as unknown as {
  __huscAnalysisInflight?: Map<string, Promise<DocumentAnalysisDTO>>;
};

function inflightMap(): Map<string, Promise<DocumentAnalysisDTO>> {
  if (!globalAnalysis.__huscAnalysisInflight) {
    globalAnalysis.__huscAnalysisInflight = new Map<string, Promise<DocumentAnalysisDTO>>();
  }
  return globalAnalysis.__huscAnalysisInflight;
}

async function runAnalysis(db: Database, doc: DocumentRecord): Promise<DocumentAnalysisDTO> {
  const chunks = db.chunks
    .filter((c) => c.documentId === doc.id)
    .sort((a, b) => a.page - b.page);
  const lessons = db.lessons
    .filter((l) => l.documentId === doc.id)
    .sort((a, b) => a.order - b.order);
  const brief = buildDocumentBrief(chunks.map((c) => ({ page: c.page, text: c.text })));

  const analysis = await generateDocumentAnalysis({ doc, chunks, lessons, brief });

  // Đọc lại DB sau khi chờ AI để không ghi đè thay đổi khác; không làm mất bản phân tích AI cũ nếu lượt mới rơi về cục bộ.
  const fresh = getDb();
  const target = fresh.documents.find((d) => d.id === doc.id);
  if (!target) return analysis;
  if (analysis.generatedBy === "local" && target.analysis?.generatedBy === "ai") {
    return target.analysis;
  }
  target.analysis = analysis;
  saveDb(fresh);
  return analysis;
}

/**
 * Phân tích nội dung tài liệu bằng AI (có dự phòng trích xuất cục bộ).
 * Kết quả được lưu vào tài liệu để lần sau xem lại không cần gọi AI.
 * Body tuỳ chọn: `{ force?: boolean }` — `true` để phân tích lại.
 */
export async function POST(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const { user, db } = guard;
  const doc = findOwnedDocument(db, user.id, id);
  if (!doc) return jsonError(404, "NOT_FOUND", "Không tìm thấy tài liệu này trong thư viện của em.");
  if (doc.status !== "ready") {
    return jsonError(
      409,
      "NOT_READY",
      "Tài liệu này chưa soạn xong (hoặc đang xử lý lại). Em đợi bài giảng soạn xong rồi phân tích nhé.",
    );
  }
  if (db.chunks.every((c) => c.documentId !== doc.id)) {
    return jsonError(409, "NO_CONTENT", "Tài liệu này không có nội dung văn bản để phân tích.");
  }

  const body = await readJsonBody<Record<string, unknown>>(req);
  const force = body?.force === true;
  if (!force && doc.analysis) {
    return jsonOk({ analysis: doc.analysis });
  }

  const map = inflightMap();
  let pending = map.get(doc.id);
  if (!pending) {
    pending = runAnalysis(db, doc).finally(() => {
      map.delete(doc.id);
    });
    map.set(doc.id, pending);
  }
  const analysis = await pending;
  return jsonOk({ analysis });
}
