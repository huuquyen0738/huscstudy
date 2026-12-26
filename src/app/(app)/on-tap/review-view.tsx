"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Info,
  Lightbulb,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  TriangleAlert,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { useToast } from "@/components/toast";
import { teacherRole, useTeacherVariant } from "@/components/teacher";
import { apiGet, apiSend, errorMessage, requestDueRefresh } from "@/lib/client";
import type { QuizAttemptResult, TodayReviewDTO, TodayReviewsDTO } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

type Phase = "loading" | "error" | "empty" | "review" | "done";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

const INTERVAL_LABEL: Record<1 | 3 | 7, string> = {
  1: "1 ngày",
  3: "3 ngày",
  7: "7 ngày",
};

const SCHEDULE_CARDS: { interval: 1 | 3 | 7; title: string; note: string; tone: string }[] = [
  {
    interval: 1,
    title: "Chu kỳ 1 ngày",
    note: "Ôn lại lần đầu sau khi làm sai",
    tone: "bg-accent-soft text-accent-ink",
  },
  {
    interval: 3,
    title: "Chu kỳ 3 ngày",
    note: "Đúng lần 1 sẽ giãn ra 3 ngày",
    tone: "bg-brand-soft text-brand",
  },
  {
    interval: 7,
    title: "Chu kỳ 7 ngày",
    note: "Đúng lần 2 sẽ giãn ra 7 ngày",
    tone: "bg-success-soft text-success",
  },
];

/**
 * Phiên ôn tập hôm nay: lấy các câu đến hạn theo chu kỳ 1 → 3 → 7 ngày,
 * chấm ngay và cho biết câu đó được hẹn lại khi nào (hoặc đã thuộc).
 */
export function ReviewView({ initialData }: { initialData: TodayReviewsDTO }) {
  const { toast } = useToast();
  const teacher = teacherRole(useTeacherVariant());
  const [phase, setPhase] = useState<Phase>(
    initialData.reviews.length > 0 ? "review" : "empty",
  );
  const [data, setData] = useState<TodayReviewsDTO | null>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, QuizAttemptResult>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const feedbackRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    setPhase("loading");
    setError(null);
    setIndex(0);
    setResults({});
    setSelected(null);
    setSubmitError(null);
    try {
      const res = await apiGet<TodayReviewsDTO>("/api/reviews/today");
      setData(res);
      setPhase(res.reviews.length > 0 ? "review" : "empty");
    } catch (err) {
      setError(errorMessage(err));
      setPhase("error");
    }
  }, []);

  const reviews = data?.reviews ?? [];
  const current: TodayReviewDTO | undefined = reviews[index];
  const currentResult = current ? results[current.question.id] : undefined;
  const submitted = Boolean(currentResult);
  const total = reviews.length;

  const stats = useMemo(() => {
    const list = Object.values(results);
    return {
      answered: list.length,
      correct: list.filter((r) => r.correct).length,
      mastered: list.filter((r) => r.mastered).length,
      scheduled: list.filter((r) => r.scheduledReview).length,
      wrong: list.filter((r) => !r.correct).length,
    };
  }, [results]);

  async function handleSubmit() {
    if (!current || selected === null || submitting || submitted) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await apiSend<QuizAttemptResult>("/api/attempts", "POST", {
        questionId: current.question.id,
        selectedIndex: selected,
        roundId: `review_${Date.now().toString(36)}_${uid("r").slice(2)}`,
        isReview: true,
      });
      setResults((prev) => ({ ...prev, [current.question.id]: res }));
      requestDueRefresh();
      setTimeout(() => {
        feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 90);
    } catch (err) {
      const msg = errorMessage(err);
      setSubmitError(msg);
      toast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (!currentResult) return;
    if (index + 1 < total) {
      setIndex(index + 1);
      setSelected(null);
      setSubmitError(null);
      setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
      return;
    }
    requestDueRefresh();
    setPhase("done");
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 40);
  }

  /* ─────────────────────────── Đang tải ─────────────────────────── */

  if (phase === "loading") {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Đang tải lịch ôn tập">
        <div className="space-y-3">
          <div className="skeleton h-3.5 w-32 rounded-full" />
          <div className="skeleton h-10 w-64 rounded-2xl" />
          <div className="skeleton h-4 w-full max-w-xl rounded-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-80 rounded-[28px]" />
      </div>
    );
  }

  /* ─────────────────────────── Lỗi tải ─────────────────────────── */

  if (phase === "error") {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-[28px] border border-danger/30 bg-surface p-7 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <TriangleAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Chưa tải được lịch ôn tập
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            {error || "Có lỗi xảy ra khi kết nối máy chủ."}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
          >
            <RefreshCw className="size-4" aria-hidden />
            Thử tải lại
          </button>
        </div>
      </div>
    );
  }

  const schedule = data?.schedule ?? [
    { interval: 1 as const, count: 0 },
    { interval: 3 as const, count: 0 },
    { interval: 7 as const, count: 0 },
  ];

  const scheduleStrip = (
    <div className="grid gap-3 sm:grid-cols-3">
      {SCHEDULE_CARDS.map((card) => {
        const count = schedule.find((s) => s.interval === card.interval)?.count ?? 0;
        return (
          <div
            key={card.interval}
            className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5"
          >
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl font-serif text-lg font-bold",
                card.tone,
              )}
            >
              {count}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{card.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{card.note}</p>
            </div>
          </div>
        );
      })}
    </div>
  );

  /* ─────────────────────────── Không có câu đến hạn ─────────────────────────── */

  if (phase === "empty") {
    return (
      <div className="space-y-6">
        <ReviewHeader />
        {scheduleStrip}

        <section className="glass-chip relative overflow-hidden rounded-[28px] border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center sm:py-14">
          <div
            className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-success/10 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-12 size-56 rounded-full bg-brand/10 blur-3xl"
            aria-hidden
          />
          <div className="relative mx-auto flex max-w-md flex-col items-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-success-soft text-success">
              <CheckCircle2 className="size-7" aria-hidden />
            </span>
            <h2 className="mt-4 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
              Hôm nay em không có câu nào đến hạn ôn
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">
              {teacher.role} chỉ hẹn ôn lại những câu em từng làm sai. Khi em làm bài kiểm tra mà
              sai câu nào, câu đó sẽ tự xuất hiện ở đây sau 1 ngày — rồi 3 ngày, 7 ngày nếu em nhớ
              đúng.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/thu-vien"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
              >
                <BookOpen className="size-4" aria-hidden />
                Về thư viện học bài mới
              </Link>
              <Link
                href="/tien-do"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
              >
                <Target className="size-4" aria-hidden />
                Xem tiến độ học tập
              </Link>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand transition hover:gap-2"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Kiểm tra lại lịch ôn
            </button>
          </div>
        </section>
      </div>
    );
  }

  /* ─────────────────────────── Xong phiên ôn ─────────────────────────── */

  if (phase === "done") {
    const percent = total > 0 ? Math.round((stats.correct / total) * 100) : 0;
    const allCorrect = stats.wrong === 0 && total > 0;
    const headline = allCorrect
      ? "Em nhớ tốt lắm, đúng hết rồi!"
      : stats.correct >= Math.ceil(total / 2)
        ? "Xong phiên ôn hôm nay rồi!"
        : "Xong phiên ôn hôm nay — mình cố thêm nhé!";
    const sub =
      stats.mastered > 0 && stats.scheduled === 0
        ? `Em đã thuộc hẳn ${stats.mastered} câu, ${teacher.roleLower} gỡ khỏi lịch ôn rồi. Giỏi lắm!`
        : stats.wrong > 0
          ? `${stats.wrong} câu chưa đúng sẽ quay lại vào ngày mai theo chu kỳ 1 ngày. Em nhớ xem lại phần giải thích trước khi ôn nhé.`
          : `Những câu đúng đã được ${teacher.roleLower} giãn lịch ôn ra xa hơn. Em cứ học bình thường, đúng hẹn mình gặp lại.`;

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <ReviewHeader />
        <section className="anim-pop-in glass-card overflow-hidden rounded-[28px]">
          <div className="relative px-6 pb-7 pt-8 text-center sm:px-9">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-success/15 to-transparent"
              aria-hidden
            />
            <div className="relative mx-auto flex size-18 items-center justify-center rounded-full bg-success-soft text-success">
              {allCorrect ? (
                <Trophy className="size-8" aria-hidden />
              ) : (
                <Award className="size-8" aria-hidden />
              )}
            </div>
            <p className="relative mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
              Hoàn thành phiên ôn tập
            </p>
            <h2 className="relative mt-1.5 font-serif text-[1.8rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.1rem]">
              {headline}
            </h2>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-2">{sub}</p>

            <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Đã ôn", value: stats.answered, tone: "text-ink" },
                { label: "Trả lời đúng", value: stats.correct, tone: "text-success" },
                { label: "Đã thuộc hẳn", value: stats.mastered, tone: "text-success" },
                { label: "Hẹn ôn lại", value: stats.scheduled, tone: "text-accent-hover" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-line bg-surface-2 px-3 py-3.5">
                  <p className={cn("font-serif text-[1.9rem] font-semibold leading-none", s.tone)}>
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold text-muted">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="relative mt-3 text-xs font-medium text-muted">
              Tỉ lệ đúng phiên này: {percent}%
            </p>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-line bg-surface-2/50 px-5 py-5 sm:flex-row sm:flex-wrap sm:items-center sm:px-7">
            <Link
              href="/thu-vien"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
            >
              <BookOpen className="size-4" aria-hidden />
              Về thư viện học bài mới
            </Link>
            <Link
              href="/tien-do"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
            >
              <Target className="size-4" aria-hidden />
              Xem tiến độ
            </Link>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink sm:ml-auto"
            >
              <RefreshCw className="size-4" aria-hidden />
              Kiểm tra lịch ôn
            </button>
          </div>
        </section>
      </div>
    );
  }

  /* ─────────────────────────── Đang ôn ─────────────────────────── */

  if (!current) return null;
  const question = current.question;
  const result = currentResult ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <ReviewHeader />

      {scheduleStrip}

      {/* Tiến độ phiên ôn */}
      <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink">
            Câu ôn {index + 1}
            <span className="font-normal text-muted"> / {total}</span>
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarClock className="size-3.5 text-accent-hover" aria-hidden />
            Hôm nay có {total} câu đến hạn • còn {total - index} câu
          </p>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5" aria-hidden>
          {reviews.map((r, i) => {
            const res = results[r.question.id];
            const state = res ? (res.correct ? "correct" : "wrong") : i === index ? "current" : "todo";
            return (
              <span
                key={r.id}
                className={cn(
                  "h-2 flex-1 rounded-full transition-colors",
                  state === "correct" && "bg-success",
                  state === "wrong" && "bg-danger",
                  state === "current" && "bg-accent/70",
                  state === "todo" && "bg-surface-3",
                )}
              />
            );
          })}
        </div>
      </div>

      {/* Thẻ câu hỏi ôn tập */}
      <section
        ref={cardRef}
        className="glass-card scroll-mt-6 overflow-hidden rounded-[28px]"
        aria-label={`Câu ôn tập ${index + 1}`}
      >
        <div className="border-b border-line bg-surface-2/50 px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink">
              <RotateCcw className="size-3.5" aria-hidden />
              Ôn tập • Chu kỳ {INTERVAL_LABEL[current.interval]}
            </span>
            <span className="text-[11px] font-medium text-muted">
              Đến hạn từ{" "}
              {new Date(current.dueAt).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
              })}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs font-semibold text-ink-2">{current.lessonTitle}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted">{current.documentTitle}</p>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-serif text-sm font-bold text-accent-ink">
              {index + 1}
            </span>
            <h2 className="pt-0.5 font-serif text-[1.25rem] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[1.4rem]">
              {question.question}
            </h2>
          </div>

          <div
            className="mt-5 space-y-2.5"
            role="radiogroup"
            aria-label={`Các đáp án cho câu ${index + 1}`}
          >
            {question.options.map((opt, i) => {
              const letter = OPTION_LETTERS[i] ?? String(i + 1);
              let state: "idle" | "selected" | "correct" | "wrong" | "dim";
              if (!result) {
                state = selected === i ? "selected" : "idle";
              } else if (i === result.correctIndex) {
                state = "correct";
              } else if (i === result.selectedIndex) {
                state = "wrong";
              } else {
                state = "dim";
              }
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={selected === i}
                  disabled={submitted || submitting}
                  onClick={() => {
                    if (submitted || submitting) return;
                    setSelected(i);
                    setSubmitError(null);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-150",
                    state === "idle" &&
                      "border-line bg-surface hover:border-accent/60 hover:bg-accent-soft/40 active:scale-[0.995]",
                    state === "selected" && "border-accent bg-accent-soft ring-4 ring-accent/15",
                    state === "correct" && "border-success bg-success-soft",
                    state === "wrong" && "border-danger bg-danger-soft",
                    state === "dim" && "border-line bg-surface opacity-55",
                    (submitted || submitting) && "cursor-default",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                      state === "idle" && "border-line-strong bg-surface-2 text-ink-2",
                      state === "selected" && "border-accent-hover bg-accent text-accent-ink",
                      state === "correct" && "border-success bg-success text-white",
                      state === "wrong" && "border-danger bg-danger text-white",
                      state === "dim" && "border-line bg-surface-2 text-muted",
                    )}
                    aria-hidden
                  >
                    {state === "correct" ? (
                      <Check className="size-4" strokeWidth={3} />
                    ) : state === "wrong" ? (
                      <X className="size-4" strokeWidth={3} />
                    ) : (
                      letter
                    )}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-sm leading-relaxed sm:text-[0.95rem]",
                      state === "idle" ? "font-medium text-ink-2" : "font-semibold text-ink",
                    )}
                  >
                    {opt}
                  </span>
                  {state === "correct" ? (
                    <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
                  ) : state === "wrong" ? (
                    <XCircle className="size-5 shrink-0 text-danger" aria-hidden />
                  ) : state === "selected" ? (
                    <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-accent-hover">
                      Đã chọn
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {submitError ? (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-danger" role="alert">
              <XCircle className="size-4 shrink-0" aria-hidden />
              {submitError}
            </p>
          ) : null}

          {!submitted ? (
            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted">
                Nhớ lại trước khi xem đáp án — như vậy trí nhớ mới bền lâu. Không giới hạn thời gian.
              </p>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={selected === null || submitting}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_14px_26px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none sm:min-w-[170px]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Đang chấm…
                  </>
                ) : (
                  <>
                    Kiểm tra đáp án
                    <ArrowRight className="size-4" aria-hidden />
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>

        {result ? (
          <div ref={feedbackRef} className="anim-fade-up border-t border-line" aria-live="polite">
            <div
              className={cn(
                "flex items-start gap-3 px-5 py-4 sm:px-7",
                result.correct ? "bg-success-soft/70" : "bg-danger-soft/60",
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full text-white",
                  result.correct ? "bg-success" : "bg-danger",
                )}
              >
                {result.correct ? (
                  <Check className="size-5" strokeWidth={3} aria-hidden />
                ) : (
                  <X className="size-5" strokeWidth={3} aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "font-serif text-lg font-semibold leading-snug",
                    result.correct ? "text-success" : "text-danger",
                  )}
                >
                  {result.correct ? "Chính xác! Em nhớ đúng rồi." : "Chưa đúng rồi — mình xem lời giải nhé."}
                </p>
                {!result.correct ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    Đáp án đúng là{" "}
                    <span className="font-semibold text-ink">
                      {OPTION_LETTERS[result.correctIndex]}. {question.options[result.correctIndex]}
                    </span>
                    .
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-3 px-5 py-4 sm:px-7">
              <div className="rounded-2xl border border-line bg-surface-2/70 px-4 py-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                  <Lightbulb className="size-3.5" aria-hidden />
                  {teacher.role} giải thích
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{result.explanation}</p>
                <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                  <BookOpen className="size-3.5 text-brand" aria-hidden />
                  Trích từ tài liệu • Trang {result.page}
                </p>
              </div>

              {/* Lịch ôn tiếp theo */}
              {result.correct && result.mastered ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-success/30 bg-success-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  <span>
                    <span className="font-semibold text-ink">Em đã thuộc câu này!</span>{" "}
                    {teacher.role} gỡ câu hỏi khỏi lịch ôn — em không cần trả lời lại nữa.
                  </span>
                </div>
              ) : result.correct && result.nextInterval ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-brand/25 bg-brand-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                  <CalendarClock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                  <span>
                    <span className="font-semibold text-ink">Em nhớ tốt lắm!</span>{" "}
                    {teacher.role} hẹn em ôn lại câu này sau{" "}
                    <span className="font-semibold text-ink">
                      {INTERVAL_LABEL[result.nextInterval]}
                    </span>{" "}
                    nữa. Cứ đúng hẹn như vậy, câu này sẽ sớm thành kiến thức của riêng em.
                  </span>
                </div>
              ) : !result.correct ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                  <RotateCcw className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
                  <span>
                    <span className="font-semibold text-ink">Chưa sao cả!</span>{" "}
                    {teacher.role} đặt lại lịch ôn câu này sau{" "}
                    <span className="font-semibold text-ink">1 ngày</span>. Em đọc kỹ lời giải bên
                    trên, mai mình gặp lại nhé.
                  </span>
                </div>
              ) : null}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_14px_26px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99]"
                >
                  {index + 1 < total ? (
                    <>
                      Câu ôn tiếp theo
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  ) : (
                    <>
                      Xem kết quả phiên ôn
                      <Trophy className="size-4" aria-hidden />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface/60 px-4 py-3 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Vì sao ôn theo chu kỳ 1 – 3 – 7 ngày? Não bộ ghi nhớ lâu hơn khi em được nhắc lại đúng
          lúc sắp quên. Mỗi lần nhớ đúng, khoảng cách giữa hai lần ôn lại được nới rộng thêm.
        </span>
      </p>
    </div>
  );
}

function ReviewHeader() {
  const teacher = teacherRole(useTeacherVariant());
  return (
    <header>
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
        <Clock3 className="size-3.5" aria-hidden />
        Ôn tập thông minh
      </p>
      <h1 className="mt-1.5 font-serif text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.25rem]">
        Ôn tập hôm nay
      </h1>
      <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-2">
        Những câu em từng làm sai sẽ quay lại đúng lúc: sau 1 ngày, 3 ngày rồi 7 ngày. Trả lời
        đúng liên tiếp, {teacher.roleLower} gỡ câu đó khỏi lịch ôn.
      </p>
    </header>
  );
}
