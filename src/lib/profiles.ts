import { DEFAULT_DAILY_GOAL } from "./constants";
import { getDb, saveDb } from "./db";
import { createSampleLibraryFor } from "./seed";
import type { User } from "./types";
import { todayKey, uid } from "./utils";
import type { SurveyInput } from "./survey";

export {
  validateSurvey,
  type SurveyInput,
  type ValidationResult,
} from "./survey";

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
