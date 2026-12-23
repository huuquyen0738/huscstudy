import { jsonOk } from "@/lib/api";
import { buildTodayReviews } from "@/lib/reviews";
import { requireProfile } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Danh sách câu hỏi đến hạn ôn hôm nay + thống kê lịch ôn theo chu kỳ 1/3/7 ngày. */
export async function GET() {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  return jsonOk(buildTodayReviews(db, user.id));
}
