import type { Level } from "./types";

/** Đường dẫn trang tài liệu (dùng query id để bản tĩnh GitHub Pages không cần route động). */
export function docHref(id: string): string {
  return `/tai-lieu?id=${encodeURIComponent(id)}`;
}

/** Đường dẫn lớp học của một bài giảng (có thể kèm mức độ). */
export function lessonHref(id: string, opts?: { level?: Level | null }): string {
  const base = `/bai-hoc?id=${encodeURIComponent(id)}`;
  return opts?.level ? `${base}&level=${opts.level}` : base;
}

/** Đường dẫn phòng kiểm tra cuối bài. */
export function quizHref(lessonId: string): string {
  return `/kiem-tra?id=${encodeURIComponent(lessonId)}`;
}
