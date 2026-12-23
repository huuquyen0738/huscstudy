import { NextResponse } from "next/server";
import { asNumber, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { getDb, removeProfileData, saveDb } from "@/lib/db";
import { toUserPublic } from "@/lib/dto";
import { attachProfileCookie, clearProfileCookie, getCurrentUser } from "@/lib/profile";
import { createProfile, validateSurvey } from "@/lib/profiles";

export const dynamic = "force-dynamic";

/** Lấy hồ sơ hiện tại (nếu đã hoàn tất khảo sát). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "NO_PROFILE", "Chưa có hồ sơ.");
  return jsonOk({ user: toUserPublic(user) });
}

/** Hoàn tất khảo sát lần đầu: tạo hồ sơ mới + tặng thư viện tài liệu mẫu. */
export async function POST(req: Request) {
  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");
  const validated = validateSurvey(body);
  if (!validated.ok) return jsonError(422, "VALIDATION", validated.message);

  const { user, sampleDocIds } = createProfile(validated.value);
  const res = NextResponse.json(
    { user: toUserPublic(user), sampleDocIds },
    { status: 201 },
  );
  attachProfileCookie(res, user.id);
  return res;
}

/** Cập nhật hồ sơ trong trang Cài đặt. */
export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "NO_PROFILE", "Em hãy hoàn tất khảo sát ngắn trước nhé.");
  const body = await readJsonBody<Record<string, unknown>>(req);
  if (!body) return jsonError(400, "INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.");

  const candidate: Record<string, unknown> = {
    name: body.name !== undefined ? body.name : user.name,
    learnerType: body.learnerType !== undefined ? body.learnerType : user.learnerType,
    grade: body.grade !== undefined ? body.grade : user.grade,
    major: body.major !== undefined ? body.major : user.major,
  };
  const validated = validateSurvey(candidate);
  if (!validated.ok) return jsonError(422, "VALIDATION", validated.message);

  const db = getDb();
  const target = db.users.find((u) => u.id === user.id);
  if (!target) return jsonError(401, "NO_PROFILE", "Không tìm thấy hồ sơ.");

  target.name = validated.value.name;
  target.learnerType = validated.value.learnerType;
  target.grade = validated.value.grade;
  target.major = validated.value.major;
  if (body.dailyGoal !== undefined) {
    const goal = asNumber(body.dailyGoal);
    if (goal === null || goal < 1 || goal > 6) {
      return jsonError(422, "VALIDATION", "Mục tiêu mỗi ngày cần nằm trong khoảng 1–6 bài.");
    }
    target.dailyGoal = Math.round(goal);
  }
  target.updatedAt = new Date().toISOString();
  saveDb(db);
  return jsonOk({ user: toUserPublic(target) });
}

/** Xoá hồ sơ + toàn bộ dữ liệu học tập để bắt đầu lại từ khảo sát. */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "NO_PROFILE", "Không tìm thấy hồ sơ để xoá.");
  const db = getDb();
  removeProfileData(db, user.id);
  saveDb(db);
  const res = NextResponse.json({ ok: true });
  clearProfileCookie(res);
  return res;
}
