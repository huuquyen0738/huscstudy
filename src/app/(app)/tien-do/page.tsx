import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChartColumn,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Flame,
  History,
  Info,
  Layers,
  RotateCcw,
  Sparkles,
  StickyNote,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { DocCover } from "@/components/doc-cover";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/profile";
import { computeStats, type RecentActivityItem } from "@/lib/stats";
import { LEARNER_TYPE_LABELS } from "@/lib/constants";
import { cn, formatMinutes, formatRelativeDate, getGreeting, pct } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tiến độ học tập",
  description:
    "Theo dõi chuỗi ngày học, thời gian tích luỹ, độ chính xác làm bài và tiến độ từng tài liệu của em.",
};

const RECENT_META: Record<
  RecentActivityItem["kind"],
  { icon: LucideIcon; tone: string; label: string }
> = {
  quiz: { icon: ClipboardCheck, tone: "bg-brand-soft text-brand", label: "Kiểm tra" },
  review: { icon: RotateCcw, tone: "bg-accent-soft text-accent-ink", label: "Ôn tập" },
  lecture: { icon: BookOpen, tone: "bg-success-soft text-success", label: "Bài giảng" },
  note: { icon: StickyNote, tone: "bg-terra-soft text-terra", label: "Ghi chú" },
};

function minutesLabel(minutes: number): string {
  return minutes < 1 ? "0 phút" : formatMinutes(minutes);
}

function greetingLine(name: string): string {
  const first = name.trim().split(/\s+/).slice(-1)[0] || name;
  return `${getGreeting()}, ${first}! Hôm nay em muốn tiến thêm một bước không?`;
}

export default async function ProgressPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");

  const db = getDb();
  const stats = computeStats(db, user);
  const fileTypeById = new Map(db.documents.map((d) => [d.id, d.fileType]));
  const goal = Math.max(1, stats.dailyGoal || 2);
  const goalPercent = pct(stats.todayLessons, goal);
  const goalDone = stats.todayLessons >= goal;

  const weekMax = Math.max(1, ...stats.week.map((d) => d.minutes));
  const weekTotalMinutes = stats.week.reduce((sum, d) => sum + d.minutes, 0);
  const activeDays = stats.week.filter((d) => d.active).length;
  const nextSubject = stats.subjects.find((s) => s.nextLessonId) ?? null;
  const schedule = (interval: 1 | 3 | 7) =>
    stats.upcoming.find((u) => u.interval === interval)?.count ?? 0;

  const statCards: {
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tone: string;
  }[] = [
    {
      label: "Chuỗi ngày học",
      value: stats.streakDays > 0 ? `${stats.streakDays} ngày` : "0 ngày",
      hint:
        stats.streakDays > 0
          ? stats.todayActive
            ? "Hôm nay em đã học — giữ lửa nhé!"
            : "Học thêm hôm nay để không đứt chuỗi!"
          : "Bắt đầu học hôm nay để mở chuỗi mới.",
      icon: Flame,
      tone: "bg-accent-soft text-accent-ink",
    },
    {
      label: "Bài đã hoàn thành",
      value: `${stats.lessonsCompleted}/${stats.lessonsTotal}`,
      hint:
        stats.lessonsInProgress > 0
          ? `${stats.lessonsInProgress} bài đang học dở dang`
          : stats.lessonsTotal > 0
            ? "Mỗi bài gồm giảng + 3 câu kiểm tra"
            : "Chưa có bài học nào",
      icon: Trophy,
      tone: "bg-success-soft text-success",
    },
    {
      label: "Độ chính xác làm bài",
      value: stats.attemptCount > 0 ? `${stats.accuracy}%` : "—",
      hint:
        stats.attemptCount > 0
          ? `${stats.correctCount}/${stats.attemptCount} câu trả lời đúng`
          : "Làm bài kiểm tra để thầy đo mức nhớ",
      icon: Target,
      tone: "bg-brand-soft text-brand",
    },
    {
      label: "Thời gian tích luỹ",
      value: stats.totalMinutes > 0 ? minutesLabel(stats.totalMinutes) : "0 phút",
      hint: `Hôm nay: ${minutesLabel(stats.todayMinutes)} • ${stats.notesCount} ghi chú`,
      icon: Clock3,
      tone: "bg-terra-soft text-terra",
    },
  ];

  return (
    <div className="space-y-6">
      {/* ───────── Tiêu đề ───────── */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            <ChartColumn className="size-3.5" aria-hidden />
            Hồ sơ học tập
          </p>
          <h1 className="mt-1.5 font-serif text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.25rem]">
            Tiến độ học tập
          </h1>
          <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-2">
            {greetingLine(user.name)}{" "}
            <span className="whitespace-nowrap text-muted">
              ({LEARNER_TYPE_LABELS[user.learnerType]} • {user.grade}
              {user.learnerType === "student" && user.major ? ` • ${user.major}` : ""})
            </span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {nextSubject?.nextLessonId ? (
            <Link
              href={`/bai-hoc/${nextSubject.nextLessonId}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
            >
              <BookOpen className="size-4" aria-hidden />
              Học tiếp bài đang dở
            </Link>
          ) : (
            <Link
              href="/thu-vien"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
            >
              <BookOpen className="size-4" aria-hidden />
              Vào thư viện
            </Link>
          )}
        </div>
      </header>

      {/* ───────── Mục tiêu hôm nay + ôn tập ───────── */}
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <section className="deep-sky relative overflow-hidden rounded-[28px] p-5 shadow-[0_24px_50px_-32px_rgb(var(--shadow)/0.7)] sm:p-6">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.13]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-accent/25 blur-3xl" aria-hidden />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative flex size-24 shrink-0 items-center justify-center">
              <svg viewBox="0 0 100 100" className="size-24 -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="8" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#f6c66d"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(goalPercent, stats.todayLessons > 0 ? 4 : 0) * 2.6389} 263.89`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-serif text-[1.7rem] font-semibold leading-none">
                  {stats.todayLessons}
                  <span className="text-base text-[#cfe6fa]">/{goal}</span>
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bfe0f8]">
                  bài hôm nay
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ffe3b0]">
                <Target className="size-3.5" aria-hidden />
                Mục tiêu mỗi ngày
              </p>
              <h2 className="mt-2.5 font-serif text-[1.45rem] font-semibold leading-snug tracking-[-0.01em] sm:text-[1.65rem]">
                {goalDone
                  ? "Em đã đạt mục tiêu hôm nay. Tuyệt vời!"
                  : stats.todayLessons > 0
                    ? `Em đã học ${stats.todayLessons}/${goal} bài. Cố thêm chút nữa nhé!`
                    : "Hôm nay mình bắt đầu từ một bài ngắn nhé!"}
              </h2>
              <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#d6eaf9]">
                {goalDone
                  ? "Học đều mỗi ngày quan trọng hơn học dồn. Em có thể ôn tập hoặc nghỉ ngơi — thầy vẫn ở đây khi em cần."
                  : `Mục tiêu là ${goal} bài mỗi ngày (mỗi bài chỉ vài phút). Em có thể đổi mục tiêu trong phần Cài đặt.`}
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#d6eaf9]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5 text-[#f6c66d]" aria-hidden />
                  Hôm nay: {minutesLabel(stats.todayMinutes)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="size-3.5 text-[#f6c66d]" aria-hidden />
                  Chuỗi {stats.streakDays} ngày
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-[#f6c66d]" aria-hidden />
                  {activeDays}/7 ngày tuần này có học
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className={cn(
            "flex flex-col rounded-[28px] border p-5 sm:p-6",
            stats.dueReviews > 0
              ? "border-accent/45 bg-accent-soft/70"
              : "border-line bg-surface",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-hover">
                <CalendarClock className="size-3.5" aria-hidden />
                Ôn tập thông minh
              </p>
              <h2 className="mt-1.5 font-serif text-[1.4rem] font-semibold leading-snug text-ink">
                {stats.dueReviews > 0
                  ? `Hôm nay có ${stats.dueReviews} câu đến hạn ôn`
                  : "Hôm nay không có câu nào đến hạn"}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                {stats.dueReviews > 0
                  ? "Chỉ mất vài phút thôi — ôn đúng lúc giúp em nhớ lâu hơn hẳn."
                  : "Câu nào em làm sai ở bài kiểm tra sẽ tự quay lại đây sau 1, 3 rồi 7 ngày."}
              </p>
            </div>
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                stats.dueReviews > 0 ? "bg-accent text-accent-ink" : "bg-success-soft text-success",
              )}
            >
              {stats.dueReviews > 0 ? (
                <CalendarClock className="size-6" aria-hidden />
              ) : (
                <CheckCircle2 className="size-6" aria-hidden />
              )}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {([1, 3, 7] as const).map((interval) => (
              <div
                key={interval}
                className="rounded-2xl border border-line/80 bg-surface/85 px-3 py-2.5 text-center"
              >
                <p className="font-serif text-xl font-semibold leading-none text-ink">
                  {schedule(interval)}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-muted">Chu kỳ {interval} ngày</p>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4">
            {stats.dueReviews > 0 ? (
              <Link
                href="/on-tap"
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover sm:w-auto"
              >
                Ôn tập ngay
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <Link
                href="/on-tap"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
              >
                Xem lịch ôn tập
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </section>
      </div>

      {stats.lessonsTotal === 0 ? (
        <section className="rounded-[28px] border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <BookOpen className="size-7" aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Chưa có bài học nào để thống kê
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-2">
            Em tải tài liệu đầu tiên lên thư viện, thầy sẽ soạn bài giảng và từ đó tiến độ học tập
            của em sẽ được ghi lại tại đây.
          </p>
          <Link
            href="/thu-vien"
            className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
          >
            Về thư viện
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      ) : (
        <>
          {/* ───────── Thẻ số liệu ───────── */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-[24px] border border-line bg-surface p-4.5 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                    {card.label}
                  </p>
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl",
                      card.tone,
                    )}
                  >
                    <card.icon className="size-4.5" aria-hidden />
                  </span>
                </div>
                <p className="mt-2 font-serif text-[1.85rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                  {card.value}
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">{card.hint}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
            {/* ───────── Biểu đồ 7 ngày ───────── */}
            <section className="rounded-[28px] border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
                    <ChartColumn className="size-5 text-brand" aria-hidden />
                    Nhịp học 7 ngày qua
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-2">
                    Số phút học ước tính mỗi ngày, dựa trên thời gian nghe giảng và làm bài.
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-2xl font-semibold leading-none text-ink">
                    {minutesLabel(weekTotalMinutes)}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-muted">tổng 7 ngày</p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex h-44 items-end gap-2 sm:gap-3.5">
                  {stats.week.map((d) => {
                    const heightPct = d.minutes > 0 ? Math.max(10, Math.round((d.minutes / weekMax) * 100)) : 0;
                    return (
                      <div
                        key={d.key}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                        title={`${d.label} ${d.dateLabel}: ${minutesLabel(d.minutes)}${d.attempts ? ` • ${d.correct}/${d.attempts} câu đúng` : ""}`}
                      >
                        <span
                          className={cn(
                            "text-[11px] font-bold tabular-nums",
                            d.minutes > 0 ? (d.isToday ? "text-brand" : "text-ink-2") : "text-muted/50",
                          )}
                        >
                          {d.minutes > 0 ? `${d.minutes}p` : "–"}
                        </span>
                        <div className="flex h-full w-full max-w-[52px] items-end rounded-xl bg-surface-2 p-1">
                          {d.minutes > 0 ? (
                            <div
                              className={cn(
                                "w-full rounded-lg transition-all",
                                d.isToday
                                  ? "bg-gradient-to-t from-primary to-[#2f8f76]"
                                  : d.active
                                    ? "bg-accent/75"
                                    : "bg-surface-3",
                              )}
                              style={{ height: `${heightPct}%` }}
                            />
                          ) : (
                            <div className="h-1.5 w-full rounded-full bg-surface-3" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2 sm:gap-3.5">
                  {stats.week.map((d) => (
                    <div key={d.key} className="min-w-0 flex-1 text-center">
                      <p
                        className={cn(
                          "text-xs font-bold",
                          d.isToday ? "text-brand" : d.active ? "text-ink-2" : "text-muted",
                        )}
                      >
                        {d.isToday ? "Hôm nay" : d.label}
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-muted">{d.dateLabel}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-[11px] font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-primary" aria-hidden />
                  Hôm nay
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-accent/75" aria-hidden />
                  Ngày có học
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-surface-3" aria-hidden />
                  Chưa học
                </span>
              </div>
            </section>

            {/* ───────── Hoạt động gần đây ───────── */}
            <section className="rounded-[28px] border border-line bg-surface p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
                <History className="size-5 text-brand" aria-hidden />
                Hoạt động gần đây
              </h2>
              <p className="mt-1 text-[13px] text-ink-2">
                Những bước em đã đi trong những ngày qua.
              </p>

              {stats.recent.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-2/60 px-4 py-8 text-center">
                  <Sparkles className="mx-auto size-6 text-accent-hover" aria-hidden />
                  <p className="mt-2 text-sm font-semibold text-ink">Chưa có hoạt động nào</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Nghe một bài giảng hoặc làm bài kiểm tra đầu tiên, hoạt động của em sẽ hiện tại
                    đây.
                  </p>
                </div>
              ) : (
                <ol className="mt-4 space-y-1">
                  {stats.recent.map((item, i) => {
                    const meta = RECENT_META[item.kind];
                    return (
                      <li
                        key={item.id}
                        className={cn(
                          "flex items-start gap-3 rounded-2xl px-2 py-2.5",
                          i === 0 && "bg-surface-2/70",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                            meta.tone,
                          )}
                        >
                          <meta.icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-[13px] font-semibold leading-snug text-ink">
                            {item.title}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-2">
                            <span className="font-semibold text-muted">{meta.label}:</span>{" "}
                            {item.detail}
                          </p>
                        </div>
                        <span className="mt-0.5 shrink-0 whitespace-nowrap text-[11px] font-medium text-muted">
                          {formatRelativeDate(item.at)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>

          {/* ───────── Tiến độ từng tài liệu ───────── */}
          {stats.subjects.length > 0 ? (
            <section className="rounded-[28px] border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
                    <Layers className="size-5 text-brand" aria-hidden />
                    Tiến độ từng tài liệu
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-2">
                    {stats.subjects.length} tài liệu đã sẵn sàng • {stats.lessonsCompleted}/
                    {stats.lessonsTotal} bài đã hoàn thành.
                  </p>
                </div>
                <Link
                  href="/thu-vien"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition hover:gap-1.5"
                >
                  Xem thư viện
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>

              <ul className="mt-4 grid gap-3 lg:grid-cols-2">
                {stats.subjects.map((s) => {
                  const done = s.completedCount >= s.lessonCount && s.lessonCount > 0;
                  return (
                    <li
                      key={s.documentId}
                      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2/50 p-4 sm:flex-row sm:items-center"
                    >
                      <Link href={`/tai-lieu/${s.documentId}`} className="flex min-w-0 flex-1 items-center gap-3.5">
                        <DocCover
                          coverIndex={s.coverIndex}
                          fileType={fileTypeById.get(s.documentId) ?? "pdf"}
                          compact
                          className="h-16 w-12 shrink-0 rounded-xl shadow-sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
                            {s.title}
                          </p>
                          <div className="mt-2 flex items-center gap-2.5">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  done ? "bg-success" : "bg-primary",
                                )}
                                style={{ width: `${s.progressPercent}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-[11px] font-bold tabular-nums text-ink-2">
                              {s.completedCount}/{s.lessonCount} bài
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] text-muted">
                            {done
                              ? "Em đã học xong trọn vẹn tài liệu này."
                              : `${s.lessonCount - s.completedCount} bài còn lại • ước tính ${minutesLabel(s.totalMinutes)}`}
                          </p>
                        </div>
                      </Link>
                      <div className="shrink-0 pl-[62px] sm:pl-0">
                        {s.nextLessonId ? (
                          <Link
                            href={`/bai-hoc/${s.nextLessonId}`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-ink transition hover:bg-primary-hover"
                            title={s.nextLessonTitle ?? undefined}
                          >
                            Học tiếp
                            <ArrowRight className="size-3.5" aria-hidden />
                          </Link>
                        ) : (
                          <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-success-soft px-3.5 text-xs font-semibold text-success">
                            <CheckCircle2 className="size-3.5" aria-hidden />
                            Hoàn thành
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </>
      )}

      <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface/60 px-4 py-3 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Số liệu được tính từ hoạt động học trên máy chủ HuscStudy của em: thời gian nghe giảng
          (khi tab đang mở), câu trả lời kiểm tra, ôn tập và ghi chú. Không có dữ liệu nào gửi ra
          bên ngoài.
        </span>
      </p>
    </div>
  );
}
