import { coverIndexFor, getDocumentLessons } from "./dto";
import type { Database, DocumentRecord, Lesson, User } from "./types";
import { addDays, startOfDay, todayKey } from "./utils";

export interface DayActivity {
  key: string;
  label: string;
  dateLabel: string;
  minutes: number;
  attempts: number;
  correct: number;
  active: boolean;
  isToday: boolean;
}

export interface SubjectProgress {
  documentId: string;
  title: string;
  coverIndex: number;
  completedCount: number;
  lessonCount: number;
  progressPercent: number;
  nextLessonId: string | null;
  nextLessonTitle: string | null;
  totalMinutes: number;
  updatedAt: string;
}

export interface RecentActivityItem {
  id: string;
  kind: "quiz" | "review" | "lecture" | "note";
  title: string;
  detail: string;
  at: string;
}

export interface StatsData {
  streakDays: number;
  totalSeconds: number;
  totalMinutes: number;
  todayMinutes: number;
  todayActive: boolean;
  lessonsCompleted: number;
  lessonsInProgress: number;
  lessonsTotal: number;
  attemptCount: number;
  correctCount: number;
  accuracy: number;
  documentsReady: number;
  documentsTotal: number;
  dueReviews: number;
  upcoming: { interval: 1 | 3 | 7; count: number }[];
  notesCount: number;
  week: DayActivity[];
  subjects: SubjectProgress[];
  recent: RecentActivityItem[];
  dailyGoal: number;
  todayLessons: number;
}

const VI_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function validUserDocs(db: Database, userId: string): DocumentRecord[] {
  return db.documents.filter((d) => d.userId === userId);
}

export function computeStats(db: Database, user: User, now = new Date()): StatsData {
  const docs = validUserDocs(db, user.id);
  const docMap = new Map(docs.map((d) => [d.id, d]));
  const lessons: Lesson[] = db.lessons
    .filter((l) => docMap.has(l.documentId))
    .sort((a, b) => a.order - b.order);
  const lessonMap = new Map(lessons.map((l) => [l.id, l]));

  const progress = db.progress.filter((p) => p.userId === user.id && lessonMap.has(p.lessonId));
  const progressByLesson = new Map(progress.map((p) => [p.lessonId, p]));
  const attempts = db.attempts.filter((a) => a.userId === user.id && lessonMap.has(a.lessonId));
  const notes = db.notes.filter((n) => n.userId === user.id && lessonMap.has(n.lessonId));
  const reviews = db.reviews.filter(
    (r) => r.userId === user.id && lessonMap.has(r.lessonId) && db.questions.some((q) => q.id === r.questionId),
  );

  const totalSeconds = progress.reduce((sum, p) => sum + (p.studySeconds || 0), 0);
  const completedLessons = lessons.filter((l) => progressByLesson.get(l.id)?.status === "completed");
  const inProgressLessons = lessons.filter((l) => {
    const p = progressByLesson.get(l.id);
    return p && p.status !== "completed";
  });

  const attemptCount = attempts.length;
  const correctCount = attempts.filter((a) => a.correct).length;
  const accuracy = attemptCount ? Math.round((correctCount / attemptCount) * 100) : 0;

  /* ── 7 ngày gần nhất ── */
  const week: DayActivity[] = [];
  const activeKeys = new Set<string>();
  const activityByKey = new Map<string, { seconds: number; attempts: number; correct: number; progressTouched: boolean }>();

  const bump = (key: string) => {
    let entry = activityByKey.get(key);
    if (!entry) {
      entry = { seconds: 0, attempts: 0, correct: 0, progressTouched: false };
      activityByKey.set(key, entry);
    }
    return entry;
  };

  for (const p of progress) {
    const key = todayKey(new Date(p.updatedAt));
    activeKeys.add(key);
    bump(key).seconds += p.studySeconds || 0;
    bump(key).progressTouched = true;
  }
  for (const a of attempts) {
    const key = todayKey(new Date(a.createdAt));
    activeKeys.add(key);
    const entry = bump(key);
    entry.attempts += 1;
    if (a.correct) entry.correct += 1;
  }
  for (const n of notes) {
    activeKeys.add(todayKey(new Date(n.createdAt)));
  }

  for (let offset = 6; offset >= 0; offset--) {
    const day = addDays(startOfDay(now), -offset);
    const key = todayKey(day);
    const entry = activityByKey.get(key);
    const seconds = entry?.seconds ?? 0;
    const dayAttempts = entry?.attempts ?? 0;
    const rawMinutes = seconds / 60 + dayAttempts * 0.75 + (entry?.progressTouched && seconds === 0 && dayAttempts === 0 ? 1 : 0);
    const minutes = rawMinutes > 0 ? Math.max(1, Math.round(rawMinutes)) : 0;
    week.push({
      key,
      label: VI_WEEKDAYS[day.getDay()],
      dateLabel: `${String(day.getDate()).padStart(2, "0")}/${String(day.getMonth() + 1).padStart(2, "0")}`,
      minutes,
      attempts: dayAttempts,
      correct: entry?.correct ?? 0,
      active: activeKeys.has(key),
      isToday: offset === 0,
    });
  }

  /* ── Chuỗi ngày học liên tiếp ── */
  let streakDays = 0;
  let cursor = startOfDay(now);
  if (!activeKeys.has(todayKey(cursor))) cursor = addDays(cursor, -1);
  while (activeKeys.has(todayKey(cursor))) {
    streakDays += 1;
    cursor = addDays(cursor, -1);
  }

  /* ── Bài học hôm nay ── */
  const today = todayKey(now);
  const todayLessonIds = new Set<string>();
  for (const a of attempts) {
    if (todayKey(new Date(a.createdAt)) === today) todayLessonIds.add(a.lessonId);
  }
  for (const p of progress) {
    if (todayKey(new Date(p.updatedAt)) === today) todayLessonIds.add(p.lessonId);
  }

  /* ── Ôn tập ── */
  const nowMs = now.getTime();
  const dueReviews = reviews.filter((r) => new Date(r.nextReviewAt).getTime() <= nowMs).length;
  const upcoming: { interval: 1 | 3 | 7; count: number }[] = [
    { interval: 1, count: reviews.filter((r) => r.interval === 1).length },
    { interval: 3, count: reviews.filter((r) => r.interval === 3).length },
    { interval: 7, count: reviews.filter((r) => r.interval === 7).length },
  ];

  /* ── Tiến độ theo tài liệu ── */
  const subjects: SubjectProgress[] = [];
  const readyDocs = docs.filter((d) => d.status === "ready");
  for (const d of readyDocs) {
    const docLessons = getDocumentLessons(db, d.id);
    if (docLessons.length === 0) continue;
    const completed = docLessons.filter((l) => progressByLesson.get(l.id)?.status === "completed").length;
    const next = docLessons.find((l) => progressByLesson.get(l.id)?.status !== "completed") ?? null;
    subjects.push({
      documentId: d.id,
      title: d.title,
      coverIndex: coverIndexFor(d.id),
      completedCount: completed,
      lessonCount: docLessons.length,
      progressPercent: Math.round((completed / docLessons.length) * 100),
      nextLessonId: next?.id ?? null,
      nextLessonTitle: next?.title ?? null,
      totalMinutes: docLessons.reduce((sum, l) => sum + l.estimatedMinutes, 0),
      updatedAt: d.updatedAt,
    });
  }
  subjects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  /* ── Hoạt động gần đây ── */
  const recent: RecentActivityItem[] = [];
  for (const a of attempts) {
    const lesson = lessonMap.get(a.lessonId);
    if (!lesson) continue;
    recent.push({
      id: `att_${a.id}`,
      kind: a.isReview ? "review" : "quiz",
      title: lesson.title,
      detail: a.isReview
        ? a.correct
          ? "Trả lời đúng câu ôn tập"
          : "Trả lời sai câu ôn tập — sẽ được hỏi lại"
        : a.correct
          ? "Làm đúng một câu kiểm tra"
          : "Làm sai một câu kiểm tra",
      at: a.createdAt,
    });
  }
  for (const p of progress) {
    if (!p.completedAt) continue;
    const lesson = lessonMap.get(p.lessonId);
    if (!lesson) continue;
    recent.push({
      id: `done_${p.id}`,
      kind: "lecture",
      title: lesson.title,
      detail: p.quizScore != null ? `Hoàn thành bài học • kiểm tra ${p.quizScore}/${p.quizTotal}` : "Hoàn thành bài học",
      at: p.completedAt,
    });
  }
  for (const n of notes) {
    const lesson = lessonMap.get(n.lessonId);
    if (!lesson) continue;
    recent.push({
      id: `note_${n.id}`,
      kind: "note",
      title: lesson.title,
      detail: `Ghi chú: ${n.text.length > 90 ? n.text.slice(0, 90) + "…" : n.text}`,
      at: n.updatedAt || n.createdAt,
    });
  }
  recent.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return {
    streakDays,
    totalSeconds,
    totalMinutes: Math.round(totalSeconds / 60),
    todayMinutes: week[week.length - 1]?.minutes ?? 0,
    todayActive: activeKeys.has(today),
    lessonsCompleted: completedLessons.length,
    lessonsInProgress: inProgressLessons.length,
    lessonsTotal: lessons.length,
    attemptCount,
    correctCount,
    accuracy,
    documentsReady: readyDocs.length,
    documentsTotal: docs.length,
    dueReviews,
    upcoming,
    notesCount: notes.length,
    week,
    subjects,
    recent: recent.slice(0, 8),
    dailyGoal: user.dailyGoal ?? 2,
    todayLessons: todayLessonIds.size,
  };
}

/** Đếm nhanh số câu ôn tập đến hạn (dùng cho badge trên thanh điều hướng). */
export function countDueReviews(db: Database, userId: string, now = new Date()): number {
  const docIds = new Set(db.documents.filter((d) => d.userId === userId).map((d) => d.id));
  const lessonIds = new Set(db.lessons.filter((l) => docIds.has(l.documentId)).map((l) => l.id));
  const nowMs = now.getTime();
  return db.reviews.filter(
    (r) =>
      r.userId === userId &&
      lessonIds.has(r.lessonId) &&
      new Date(r.nextReviewAt).getTime() <= nowMs &&
      db.questions.some((q) => q.id === r.questionId),
  ).length;
}
