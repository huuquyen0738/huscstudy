import { PUPIL_GRADES, STUDENT_YEARS } from "./constants";
import type { LearnerType } from "./types";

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

/** Kiểm tra dữ liệu khảo sát 30 giây (dùng chung cho API máy chủ và bản tĩnh). */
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
