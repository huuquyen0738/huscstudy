import { DEFAULT_DAILY_GOAL, PUPIL_GRADES, STUDENT_YEARS } from "./constants";
import { getDb, saveDb } from "./db";
import { createSampleLibraryFor } from "./seed";
import type { LearnerType, User } from "./types";
import { todayKey, uid } from "./utils";

export interface SurveyInput {
  name: string;
  learnerType: LearnerType;
  grade: string;
  major: string;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; message: string };

function cleanName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

export function validateSurvey(raw: Record<string, unknown>): ValidationResult<SurveyInput> {
  const name = cleanName(raw.name);
  if (name.length < 2) return { ok: false, message: "Em hãy nhập họ tên (ít nhất 2 ký tự) để thầy biết em là ai nhé." };
  if (name.length > 40) return { ok: false, message: "Họ tên hơi dài rồi — em nhập tối đa 40 ký tự thôi nhé." };

  const learnerType = raw.learnerType === "student" ? "student" : raw.learnerType === "pupil" ? "pupil" : null;
  if (!learnerType) return { ok: false, message: "Em chọn giúp thầy: em là học sinh hay sinh viên?" };

  const gradeRaw = typeof raw.grade === "string" ? raw.grade.trim() : "";
  const allowed = learnerType === "pupil" ? (PUPIL_GRADES as readonly string[]) : (STUDENT_YEARS as readonly string[]);
  if (!allowed.includes(gradeRaw)) {
    return {
      ok: false,
      message: learnerType === "pupil" ? "Em hãy chọn lớp đang học (Lớp 6 – Lớp 12)." : "Em hãy chọn năm đang học (Năm 1 – Năm 5+).",
    };
  }

  let major = "";
  if (learnerType === "student") {
    major = cleanName(raw.major);
    if (major.length < 2) return { ok: false, message: "Em nhập giúp thầy ngành học của mình nhé (ví dụ: Công nghệ thông tin)." };
    if (major.length > 60) return { ok: false, message: "Tên ngành hơi dài — em nhập tối đa 60 ký tự nhé." };
  }

  return { ok: true, value: { name, learnerType, grade: gradeRaw, major } };
}

/** Tạo hồ sơ mới từ khảo sát + tặng kèm thư viện tài liệu mẫu. */
export function createProfile(input: SurveyInput): { user: User; sampleDocIds: string[] } {
  const db = getDb();
  const now = new Date().toISOString();
  const user: User = {
    id: uid("u"),
    name: input.name,
    learnerType: input.learnerType,
    grade: input.grade,
    major: input.major,
    createdAt: now,
    updatedAt: now,
    usage: { date: todayKey(), docsProcessed: 0 },
    dailyGoal: DEFAULT_DAILY_GOAL,
  };
  db.users.push(user);
  const sampleDocIds = createSampleLibraryFor(db, user.id);
  saveDb(db);
  return { user, sampleDocIds };
}

export function normalizeUsage(user: User): void {
  const today = todayKey();
  if (!user.usage || user.usage.date !== today) {
    user.usage = { date: today, docsProcessed: 0 };
  }
}

export function touchUsage(user: User): void {
  normalizeUsage(user);
  user.usage.docsProcessed += 1;
}

export function gradeLabel(user: Pick<User, "learnerType" | "grade" | "major">): string {
  if (user.learnerType === "student") {
    return user.major ? `Sinh viên ${user.grade} • ${user.major}` : `Sinh viên ${user.grade}`;
  }
  return `Học sinh ${user.grade}`;
}
