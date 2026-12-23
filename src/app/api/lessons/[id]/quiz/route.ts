import { jsonError, jsonOk } from "@/lib/api";
import { buildQuizPayload } from "@/lib/quiz";
import { requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Câu hỏi kiểm tra đã ẩn đáp án + giải thích (chỉ chấm khi nộp ở /api/attempts). */
export async function GET(_req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const payload = buildQuizPayload(guard.db, guard.user.id, id);
  if (!payload) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  return jsonOk(payload);
}
