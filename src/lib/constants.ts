export const APP_NAME = "HuscStudy";
export const APP_TAGLINE = "Gia sư tài liệu thông minh";

/** Cookie giữ mã hồ sơ người học (không phải đăng nhập — chỉ để nhớ khảo sát). */
export const PROFILE_COOKIE = "husc_profile";
export const LEVEL_COOKIE = "husc_level";

export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".pptx"] as const;
export const ACCEPT_ATTR =
  ".pdf,.docx,.txt,.pptx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation";

export const PUPIL_GRADES = [
  "Lớp 6",
  "Lớp 7",
  "Lớp 8",
  "Lớp 9",
  "Lớp 10",
  "Lớp 11",
  "Lớp 12",
] as const;

export const STUDENT_YEARS = ["Năm 1", "Năm 2", "Năm 3", "Năm 4", "Năm 5+"] as const;

export const LEARNER_TYPE_LABELS = {
  pupil: "Học sinh",
  student: "Sinh viên",
} as const;

export const DEFAULT_DAILY_GOAL = 2;

export function getDailyDocLimit(): number {
  const n = Number(process.env.DAILY_DOC_LIMIT ?? 5);
  return Number.isFinite(n) && n > 0 ? n : 5;
}

export function getMaxFileMb(): number {
  const n = Number(process.env.MAX_FILE_MB ?? 20);
  return Number.isFinite(n) && n > 0 ? n : 20;
}

export function getMaxPdfPages(): number {
  const n = Number(process.env.MAX_PDF_PAGES ?? 150);
  return Number.isFinite(n) && n > 0 ? n : 150;
}

export function getMaxLessons(): number {
  const n = Number(process.env.MAX_LESSONS_PER_DOC ?? 12);
  return Number.isFinite(n) && n > 0 ? n : 12;
}
