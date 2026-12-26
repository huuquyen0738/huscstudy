"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Info,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { useToast } from "@/components/toast";
import { teacherRole, type TeacherVariant } from "@/components/teacher";
import {
  apiSend,
  errorMessage,
  getPreferredVoice,
  requestDueRefresh,
  subscribePrefs,
  type PreferredVoice,
} from "@/lib/client";
import { lessonHref } from "@/lib/paths";
import type { PublicQuestion, QuizAttemptResult, QuizPayload } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

interface AnswerState {
  selectedIndex: number;
  result: QuizAttemptResult | null;
  submitting: boolean;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];
const getServerVoice = (): PreferredVoice => "thay";

/**
 * Phòng kiểm tra cuối bài: mỗi lần một câu trắc nghiệm, chấm ngay khi nộp,
 * hiện giải thích + số trang + hẹn lịch ôn tập cho câu sai.
 */
export function QuizRoom({ initialQuiz }: { initialQuiz: QuizPayload }) {
  const { toast } = useToast();
  const { lesson, questions } = initialQuiz;
  const voice = useSyncExternalStore<PreferredVoice>(
    subscribePrefs,
    getPreferredVoice,
    getServerVoice,
  );
  const teacherVariant: TeacherVariant = voice === "co" ? "co" : "thay";
  const teacher = teacherRole(teacherVariant);

  const [index, setIndex] = useState(0);
  const [roundId, setRoundId] = useState(() => `round_${Date.now().toString(36)}_${uid("r").slice(2)}`);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<"quiz" | "summary">("quiz");
  const [bestScore, setBestScore] = useState<number | null>(lesson.progress.bestScore);
  const [roundScore, setRoundScore] = useState<{ correct: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const feedbackRef = useRef<HTMLDivElement>(null);
  const questionCardRef = useRef<HTMLDivElement>(null);

  const total = questions.length;
  const question: PublicQuestion | undefined = questions[index];
  const answer = question ? answers[question.id] : undefined;
  const submitted = Boolean(answer?.result);
  const submitting = Boolean(answer?.submitting);
  const result = answer?.result ?? null;

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id]?.result)).length,
    [questions, answers],
  );

  const correctCount = useMemo(
    () => questions.filter((q) => answers[q.id]?.result?.correct).length,
    [questions, answers],
  );

  async function handleSubmit() {
    if (!question || selected === null || submitting || submitted) return;
    setError(null);
    const q = question;
    const pick = selected;
    setAnswers((prev) => ({
      ...prev,
      [q.id]: { selectedIndex: pick, result: null, submitting: true },
    }));
    try {
      const res = await apiSend<QuizAttemptResult>("/api/attempts", "POST", {
        questionId: q.id,
        selectedIndex: pick,
        roundId,
        isReview: false,
      });
      setAnswers((prev) => ({
        ...prev,
        [q.id]: { selectedIndex: pick, result: res, submitting: false },
      }));
      if (res.scheduledReview) requestDueRefresh();
      if (res.roundScore?.completed) {
        setRoundScore({ correct: res.roundScore.correct, total: res.roundScore.total });
        setBestScore((prev) =>
          prev === null ? res.roundScore!.correct : Math.max(prev, res.roundScore!.correct),
        );
        requestDueRefresh();
      }
      setTimeout(() => {
        feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 90);
    } catch (err) {
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[q.id];
        return next;
      });
      const msg = errorMessage(err);
      setError(msg);
      toast(msg, "error");
    }
  }

  function handleNext() {
    if (!question || !submitted) return;
    if (index + 1 < total) {
      setIndex(index + 1);
      setSelected(null);
      setError(null);
      setTimeout(() => {
        questionCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
      return;
    }
    if (!roundScore) {
      const fallbackCorrect = questions.filter((q) => answers[q.id]?.result?.correct).length;
      const finalScore = { correct: fallbackCorrect, total };
      setRoundScore(finalScore);
      setBestScore((prev) => (prev === null ? fallbackCorrect : Math.max(prev, fallbackCorrect)));
    }
    setView("summary");
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 40);
  }

  function handleRestart() {
    setIndex(0);
    setRoundId(`round_${Date.now().toString(36)}_${uid("r").slice(2)}`);
    setAnswers({});
    setSelected(null);
    setRoundScore(null);
    setError(null);
    setView("quiz");
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 40);
  }

  /* ─────────────────────────── Không có câu hỏi ─────────────────────────── */

  if (total === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="glass-card rounded-[28px] px-6 py-12 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-muted">
            <BookOpen className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Bài giảng này chưa có câu kiểm tra
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            Em quay lại nghe bài giảng nhé. Nếu tài liệu được soạn lại, câu hỏi sẽ xuất hiện tại đây.
          </p>
          <Link
            href={lessonHref(lesson.id)}
            className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Về bài giảng
          </Link>
        </div>
      </div>
    );
  }

  /* ─────────────────────────── Tổng kết ─────────────────────────── */

  if (view === "summary") {
    const correct = roundScore?.correct ?? correctCount;
    const wrong = total - correct;
    const percent = Math.round((correct / total) * 100);
    const headline =
      correct === total
        ? "Tuyệt vời, em làm đúng hết!"
        : correct >= Math.ceil((total * 2) / 3)
          ? "Em làm tốt lắm!"
          : correct >= 1
            ? "Khá lắm, mình cùng ôn thêm nhé!"
            : `Đừng lo, ${teacher.roleLower} sẽ nhắc em ôn lại!`;
    const sub =
      correct === total
        ? `Em đã nắm chắc nội dung bài này. ${teacher.role} tự hào về em!`
        : wrong > 0
          ? `${wrong} câu chưa đúng đã được ${teacher.roleLower} xếp vào lịch ôn tập sau 1 ngày. Ôn đúng hẹn, em sẽ nhớ lâu hơn hẳn.`
          : "Em xem lại phần giải thích rồi thử làm lại một lượt nhé.";

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          href={lessonHref(lesson.id)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-brand"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Về bài giảng
        </Link>

        <section className="anim-pop-in glass-card overflow-hidden rounded-[28px]">
          <div className="relative px-6 pb-7 pt-8 text-center sm:px-9">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-accent/15 to-transparent"
              aria-hidden
            />
            <div className="relative mx-auto flex size-18 items-center justify-center rounded-full bg-accent-soft text-accent-ink shadow-[0_12px_24px_-14px_rgba(226,162,59,0.8)]">
              {correct === total ? (
                <Trophy className="size-8" aria-hidden />
              ) : correct >= 1 ? (
                <Award className="size-8" aria-hidden />
              ) : (
                <Lightbulb className="size-8" aria-hidden />
              )}
            </div>
            <p className="relative mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
              Hoàn thành bài kiểm tra
            </p>
            <h1 className="relative mt-1.5 font-serif text-[1.8rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.1rem]">
              {headline}
            </h1>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-2">{sub}</p>

            <div className="relative mt-6 grid grid-cols-2 gap-3 sm:mx-auto sm:max-w-sm">
              <div className="rounded-2xl border border-line bg-surface-2 px-4 py-3.5">
                <p className="font-serif text-[2rem] font-semibold leading-none text-ink">
                  {correct}
                  <span className="text-lg text-muted">/{total}</span>
                </p>
                <p className="mt-1.5 text-xs font-semibold text-muted">Số câu đúng</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface-2 px-4 py-3.5">
                <p className="font-serif text-[2rem] font-semibold leading-none text-ink">
                  {percent}
                  <span className="text-lg text-muted">%</span>
                </p>
                <p className="mt-1.5 text-xs font-semibold text-muted">
                  {bestScore !== null ? `Cao nhất: ${bestScore}/${total}` : "Lần làm đầu tiên"}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-line px-5 py-5 sm:px-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Xem lại {total} câu vừa làm
            </p>
            <ol className="mt-3 space-y-2.5">
              {questions.map((q, i) => {
                const r = answers[q.id]?.result;
                const ok = Boolean(r?.correct);
                return (
                  <li
                    key={q.id}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl border px-3.5 py-3",
                      ok
                        ? "border-success/25 bg-success-soft/50"
                        : "border-danger/25 bg-danger-soft/50",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-white",
                        ok ? "bg-success" : "bg-danger",
                      )}
                    >
                      {ok ? (
                        <Check className="size-3.5" strokeWidth={3} aria-hidden />
                      ) : (
                        <X className="size-3.5" strokeWidth={3} aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-snug text-ink">
                        Câu {i + 1}: {q.question}
                      </p>
                      {r ? (
                        <p className="mt-1 text-xs leading-relaxed text-ink-2">
                          {ok ? (
                            "Em trả lời đúng."
                          ) : (
                            <>
                              Đáp án đúng:{" "}
                              <span className="font-semibold text-ink">
                                {OPTION_LETTERS[r.correctIndex]}. {q.options[r.correctIndex]}
                              </span>
                            </>
                          )}
                          <span className="text-muted"> • Trang {r.page}</span>
                        </p>
                      ) : null}
                    </div>
                    <Link
                      href={lessonHref(lesson.id)}
                      className="mt-0.5 hidden shrink-0 items-center gap-1 text-[11px] font-semibold text-brand transition hover:gap-1.5 sm:inline-flex"
                    >
                      Ôn lại
                      <ArrowRight className="size-3" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ol>

            {wrong > 0 ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
                <span>
                  <span className="font-semibold text-ink">Lịch ôn tập:</span> {wrong} câu sai sẽ
                  quay lại ở mục Ôn tập sau 1 ngày. Trả lời đúng, {teacher.roleLower} giãn lịch
                  thành 3 ngày rồi 7 ngày — sau đó em coi như đã thuộc hẳn.
                </span>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-success/30 bg-success-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <span>
                  Em đúng hết cả {total} câu nên không có câu nào phải ôn lại. Sang bài mới thôi!
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 border-t border-line bg-surface-2/50 px-5 py-5 sm:flex-row sm:flex-wrap sm:items-center sm:px-7">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
            >
              <RotateCcw className="size-4" aria-hidden />
              Làm lại bài kiểm tra
            </button>
            <Link
              href={lessonHref(lesson.id)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
            >
              <BookOpen className="size-4" aria-hidden />
              Về bài giảng
            </Link>
            {wrong > 0 ? (
              <Link
                href="/on-tap"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-accent/50 bg-accent-soft px-4 text-sm font-semibold text-accent-ink transition hover:border-accent"
              >
                <CalendarClock className="size-4" aria-hidden />
                Xem lịch ôn tập
              </Link>
            ) : null}
            {lesson.nextLesson ? (
              <Link
                href={lessonHref(lesson.nextLesson.id)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover sm:ml-auto"
              >
                Học bài tiếp theo
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : null}
          </div>
        </section>
      </div>
    );
  }

  /* ─────────────────────────── Đang làm bài ─────────────────────────── */

  if (!question) return null;

  const progressPercent = Math.round((answeredCount / total) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Đường dẫn + tiêu đề */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          href={lessonHref(lesson.id)}
          className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-brand"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          <span className="truncate">Về bài giảng</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted">
          <BookOpen className="size-3.5" aria-hidden />
          <span className="max-w-[200px] truncate sm:max-w-xs">{lesson.documentTitle}</span>
        </span>
      </div>

      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          Kiểm tra cuối bài • Bài {lesson.order}/{lesson.totalLessons}
        </p>
        <h1 className="mt-1.5 font-serif text-[1.65rem] font-semibold leading-[1.18] tracking-[-0.02em] text-ink sm:text-[2rem]">
          {lesson.title}
        </h1>
      </header>

      {!lesson.progress.lectureCompleted && total > 0 ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent-soft/70 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
          <Info className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
          <span>
            Em chưa nghe hết bài giảng. Vẫn làm kiểm tra được nhé, nhưng nghe {teacher.roleLower}{" "}
            giảng trước rồi làm sẽ dễ hơn nhiều.{" "}
            <Link href={lessonHref(lesson.id)} className="font-semibold text-brand underline-offset-2 hover:underline">
              Quay lại nghe giảng
            </Link>
          </span>
        </div>
      ) : null}

      {/* Tiến độ làm bài */}
      <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink">
            Câu {index + 1}
            <span className="font-normal text-muted"> / {total}</span>
          </p>
          <p className="text-xs font-medium text-muted">
            Đã trả lời {answeredCount}/{total} câu
          </p>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5" aria-hidden>
          {questions.map((q, i) => {
            const r = answers[q.id]?.result;
            const state = r ? (r.correct ? "correct" : "wrong") : i === index ? "current" : "todo";
            return (
              <span
                key={q.id}
                className={cn(
                  "h-2 flex-1 rounded-full transition-colors",
                  state === "correct" && "bg-success",
                  state === "wrong" && "bg-danger",
                  state === "current" && "bg-primary/35",
                  state === "todo" && "bg-surface-3",
                )}
              />
            );
          })}
        </div>
        <p className="sr-only">Tiến độ {progressPercent}%</p>
      </div>

      {/* Thẻ câu hỏi */}
      <section
        ref={questionCardRef}
        className="glass-card overflow-hidden rounded-[28px] scroll-mt-6"
        aria-label={`Câu hỏi ${index + 1}`}
      >
        <div className="p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-serif text-sm font-bold text-brand">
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
                    setError(null);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-150",
                    state === "idle" &&
                      "border-line bg-surface hover:border-brand/40 hover:bg-brand-soft/35 active:scale-[0.995]",
                    state === "selected" &&
                      "border-brand bg-brand-soft ring-4 ring-brand/10",
                    state === "correct" &&
                      "border-success bg-success-soft",
                    state === "wrong" && "border-danger bg-danger-soft",
                    state === "dim" && "border-line bg-surface opacity-55",
                    (submitted || submitting) && "cursor-default",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                      state === "idle" && "border-line-strong bg-surface-2 text-ink-2",
                      state === "selected" && "border-brand bg-primary text-primary-ink",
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
                      state === "selected"
                        ? "font-semibold text-ink"
                        : state === "correct"
                          ? "font-semibold text-ink"
                          : state === "wrong"
                            ? "font-medium text-ink"
                            : "font-medium text-ink-2",
                    )}
                  >
                    {opt}
                  </span>
                  {state === "correct" ? (
                    <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
                  ) : state === "wrong" ? (
                    <XCircle className="size-5 shrink-0 text-danger" aria-hidden />
                  ) : state === "selected" ? (
                    <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-brand">
                      Đã chọn
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {error ? (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-danger" role="alert">
              <XCircle className="size-4 shrink-0" aria-hidden />
              {error}
            </p>
          ) : null}

          {!submitted ? (
            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted">
                Chọn một đáp án em thấy đúng nhất rồi bấm kiểm tra. {teacher.role} giải thích ngay,
                không giới hạn thời gian.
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

        {/* Phản hồi ngay sau khi trả lời */}
        {result ? (
          <div
            ref={feedbackRef}
            className="anim-fade-up border-t border-line"
            aria-live="polite"
          >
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
                  {result.correct ? "Chính xác! Em trả lời đúng." : "Chưa đúng rồi — mình xem lời giải nhé."}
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

              {!result.correct && result.scheduledReview ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                  <CalendarClock className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
                  <span>
                    Câu này đã được {teacher.roleLower} xếp vào{" "}
                    <span className="font-semibold text-ink">lịch ôn tập sau 1 ngày</span>. Em trả
                    lời đúng ở mục Ôn tập, {teacher.roleLower} sẽ giãn lịch thành 3 ngày rồi 7
                    ngày.
                  </span>
                </div>
              ) : null}
              {result.correct ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-success/30 bg-success-soft/50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  <span>
                    Em nắm tốt lắm! {index + 1 < total ? "Thử sức câu tiếp theo nhé." : "Xem kết quả cả bài thôi!"}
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
                      Câu tiếp theo
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  ) : (
                    <>
                      Xem kết quả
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
          {lesson.keyPoints[0] ? (
            <>
              <span className="font-semibold text-ink-2">Gợi ý ôn nhanh:</span> {lesson.keyPoints[0]}
            </>
          ) : (
            `Câu hỏi được soạn bám sát nội dung tài liệu. Em làm sai không sao — ${teacher.roleLower} sẽ nhắc em ôn lại đúng lúc.`
          )}
        </span>
      </p>
    </div>
  );
}
