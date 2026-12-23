import { jsonError, jsonOk } from "@/lib/api";
import { buildLessonDetail } from "@/lib/dto";
import { requireProfile } from "@/lib/route-helpers";
import type { Level } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function parseLevel(value: string | null): Level {
  return value === "easy" || value === "deep" ? value : "normal";
}

/** Chi tiết bài học đã lọc theo mức độ (easy / normal / deep). */
export async function GET(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const level = parseLevel(new URL(req.url).searchParams.get("level"));
  const detail = buildLessonDetail(guard.db, guard.user.id, id, level);
  if (!detail) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");
  return jsonOk(detail);
}
