import { jsonOk } from "@/lib/api";
import { toUserPublic } from "@/lib/dto";
import { requireProfile } from "@/lib/route-helpers";
import { computeStats } from "@/lib/stats";
import type { FileType } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Số liệu trang Tiến độ học tập (chuỗi ngày, thời gian, độ chính xác, tiến độ từng tài liệu). */
export async function GET() {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  const stats = computeStats(db, user);
  const fileTypes: Record<string, FileType> = {};
  for (const doc of db.documents) {
    if (doc.userId === user.id) fileTypes[doc.id] = doc.fileType;
  }
  return jsonOk({ stats, user: toUserPublic(user), fileTypes });
}
