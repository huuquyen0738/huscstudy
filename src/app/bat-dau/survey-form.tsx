"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  Check,
  Clock3,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Teacher } from "@/components/teacher";
import { ThemeToggle } from "@/components/theme-toggle";
import { apiSend, errorMessage } from "@/lib/client";
import { PUPIL_GRADES, STUDENT_YEARS } from "@/lib/constants";
import type { LearnerType, UserPublic } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SurveyForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [learnerType, setLearnerType] = useState<LearnerType | null>(null);
  const [grade, setGrade] = useState("");
  const [major, setMajor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<"name" | "type" | "grade" | "major" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function chooseType(type: LearnerType) {
    setLearnerType(type);
    setFieldError(null);
    setError(null);
    if (type === "pupil") {
      setGrade((PUPIL_GRADES as readonly string[]).includes(grade) ? grade : "Lớp 10");
    } else {
      setGrade((STUDENT_YEARS as readonly string[]).includes(grade) ? grade : "Năm 1");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setFieldError(null);

    const cleanName = name.replace(/\s+/g, " ").trim();
    if (cleanName.length < 2) {
      setFieldError("name");
      setError("Em hãy nhập họ tên (ít nhất 2 ký tự) để thầy biết em là ai nhé.");
      return;
    }
    if (!learnerType) {
      setFieldError("type");
      setError("Em chọn giúp thầy: em là học sinh hay sinh viên?");
      return;
    }
    if (!grade) {
      setFieldError("grade");
      setError(
        learnerType === "pupil"
          ? "Em hãy chọn lớp đang học nhé."
          : "Em hãy chọn năm đang học nhé.",
      );
      return;
    }
    if (learnerType === "student" && major.trim().length < 2) {
      setFieldError("major");
      setError("Em nhập giúp thầy ngành học của mình nhé (ví dụ: Công nghệ thông tin).");
      return;
    }

    setSubmitting(true);
    try {
      await apiSend<{ user: UserPublic }>("/api/profile", "POST", {
        name: cleanName,
        learnerType,
        grade,
        major: learnerType === "student" ? major.trim() : "",
      });
      router.replace("/thu-vien?chao=1");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="paper-texture flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface/80 px-4 text-sm font-medium text-ink-2 backdrop-blur transition hover:border-line-strong hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">Trang chủ</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-stretch gap-6 px-4 pb-12 pt-2 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:px-8">
        {/* Cột giới thiệu + thầy Husc */}
        <aside className="deep-sky relative order-2 overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_rgb(var(--shadow)/0.6)] lg:order-1">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-accent/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-10 right-10 size-52 rounded-full bg-[#6fc9f5]/20 blur-3xl" aria-hidden />

          <div className="relative flex h-full flex-col px-6 pb-0 pt-7 sm:px-9 sm:pt-9">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#ffe3b0]">
              <Sparkles className="size-3.5" aria-hidden />
              Bắt đầu trong 30 giây
            </span>
            <h1 className="mt-4 font-serif text-3xl font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[2.5rem]">
              Chào em, thầy là <span className="italic text-[#f6c66d]">Husc</span>.
            </h1>
            <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-[#d6eaf9] sm:text-base">
              Cho thầy biết tên và em đang học lớp mấy, ngành gì — thầy sẽ gọi đúng tên em
              và chọn cách giảng vừa sức nhất. Không cần đăng nhập, không mật khẩu.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-[#e6f2fc]">
              {[
                { icon: Clock3, text: "Chỉ 3 câu hỏi ngắn, xong ngay trong 30 giây" },
                { icon: ShieldCheck, text: "Không tài khoản, không email, không mật khẩu" },
                { icon: GraduationCap, text: "Tặng kèm 2 tài liệu mẫu có bài giảng sẵn" },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/12 text-[#f6c66d]">
                    <item.icon className="size-3.5" aria-hidden />
                  </span>
                  <span className="leading-relaxed">{item.text}</span>
                </li>
              ))}
            </ul>

            <div className="relative mt-auto flex justify-end pt-4">
              <div className="relative mr-1 hidden max-w-[220px] rounded-2xl rounded-br-md border border-white/15 bg-white/10 px-4 py-3 text-sm leading-relaxed text-[#f3faff] backdrop-blur sm:block lg:mr-2">
                “Học không phải là nhớ hết mọi thứ — mà là hiểu được điều cốt lõi.”
                <span className="mt-1 block text-xs text-[#bfe0f8]">— Thầy Husc</span>
              </div>
              <Teacher
                speaking={false}
                gesture="wave"
                decorative
                className="absolute -bottom-1 right-0 h-[240px] w-auto drop-shadow-[0_18px_22px_rgba(0,0,0,0.28)] sm:h-[280px] lg:h-[330px]"
              />
            </div>
          </div>
        </aside>

        {/* Biểu mẫu khảo sát */}
        <section className="order-1 lg:order-2">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-[28px] border border-line bg-surface p-5 shadow-[0_24px_60px_-36px_rgb(var(--shadow)/0.45)] sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                  Khảo sát ngắn
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-[1.7rem]">
                  Em cho thầy biết chút nhé
                </h2>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted sm:inline-flex">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                1 / 1 bước
              </span>
            </div>

            {error ? (
              <div
                role="alert"
                className="anim-fade-in mt-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
              >
                <X className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="leading-relaxed">{error}</span>
              </div>
            ) : null}

            {/* 1. Họ tên */}
            <div className="mt-6">
              <label htmlFor="survey-name" className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <UserRound className="size-4 text-brand" aria-hidden />
                Họ và tên của em
              </label>
              <input
                id="survey-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={40}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldError === "name") setFieldError(null);
                }}
                placeholder="Ví dụ: Nguyễn Minh Anh"
                aria-invalid={fieldError === "name"}
                className={cn(
                  "mt-2 h-12 w-full rounded-2xl border bg-surface-2 px-4 text-[0.98rem] font-medium outline-none transition placeholder:font-normal focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12",
                  fieldError === "name" ? "border-danger" : "border-line",
                )}
              />
              <p className="mt-1.5 text-xs text-muted">Thầy sẽ dùng tên này để chào em mỗi khi vào lớp.</p>
            </div>

            {/* 2. Học sinh hay sinh viên */}
            <fieldset className="mt-6">
              <legend className="text-sm font-semibold text-ink">Em đang là…</legend>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: "pupil" as LearnerType,
                      label: "Học sinh",
                      hint: "THCS & THPT • Lớp 6 – 12",
                      icon: Backpack,
                    },
                    {
                      value: "student" as LearnerType,
                      label: "Sinh viên",
                      hint: "Cao đẳng & Đại học",
                      icon: GraduationCap,
                    },
                  ]
                ).map((opt) => {
                  const selected = learnerType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => chooseType(opt.value)}
                      aria-pressed={selected}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-200",
                        selected
                          ? "border-brand bg-brand-soft shadow-[0_10px_24px_-16px_rgb(var(--shadow)/0.5)]"
                          : "border-line bg-surface-2 hover:border-line-strong hover:bg-surface",
                        fieldError === "type" && !selected && "border-danger/50",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-xl transition",
                          selected ? "bg-primary text-primary-ink" : "bg-surface text-brand",
                        )}
                      >
                        <opt.icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.98rem] font-semibold text-ink">{opt.label}</span>
                        <span className="mt-0.5 block text-xs text-muted">{opt.hint}</span>
                      </span>
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                          selected ? "border-brand bg-brand text-surface" : "border-line-strong",
                        )}
                        aria-hidden
                      >
                        {selected ? <Check className="size-3" strokeWidth={3.2} /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 3. Lớp / năm + ngành */}
            <div
              className={cn(
                "mt-6 transition-opacity duration-300",
                learnerType ? "opacity-100" : "pointer-events-none opacity-45",
              )}
              aria-hidden={!learnerType}
            >
              {learnerType !== "student" ? (
                <>
                  <p className="text-sm font-semibold text-ink">Em đang học lớp mấy?</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PUPIL_GRADES.map((g) => {
                      const selected = learnerType === "pupil" && grade === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          disabled={!learnerType}
                          onClick={() => {
                            setGrade(g);
                            setFieldError(null);
                          }}
                          aria-pressed={selected}
                          className={cn(
                            "h-10 rounded-full border px-4 text-sm font-semibold transition",
                            selected
                              ? "border-primary bg-primary text-primary-ink shadow-sm"
                              : "border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:bg-surface",
                          )}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-semibold text-ink">Em đang học năm thứ mấy?</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {STUDENT_YEARS.map((y) => {
                        const selected = grade === y;
                        return (
                          <button
                            key={y}
                            type="button"
                            onClick={() => {
                              setGrade(y);
                              setFieldError(null);
                            }}
                            aria-pressed={selected}
                            className={cn(
                              "h-10 rounded-full border px-4 text-sm font-semibold transition",
                              selected
                                ? "border-primary bg-primary text-primary-ink shadow-sm"
                                : "border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:bg-surface",
                            )}
                          >
                            {y}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="survey-major" className="text-sm font-semibold text-ink">
                      Ngành học của em
                    </label>
                    <input
                      id="survey-major"
                      name="major"
                      type="text"
                      maxLength={60}
                      value={major}
                      onChange={(e) => {
                        setMajor(e.target.value);
                        if (fieldError === "major") setFieldError(null);
                      }}
                      placeholder="Ví dụ: Công nghệ thông tin"
                      aria-invalid={fieldError === "major"}
                      className={cn(
                        "mt-2 h-12 w-full rounded-2xl border bg-surface-2 px-4 text-[0.98rem] font-medium outline-none transition placeholder:font-normal focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12",
                        fieldError === "major" ? "border-danger" : "border-line",
                      )}
                    />
                    <p className="mt-1.5 text-xs text-muted">
                      Thầy sẽ ưu tiên ví dụ liên quan đến ngành của em khi soạn bài.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-7 inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-base font-semibold text-primary-ink shadow-[0_18px_32px_-18px_rgba(9, 86, 158,0.8)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                  Thầy đang chuẩn bị lớp học…
                </>
              ) : (
                <>
                  Vào lớp học cùng thầy
                  <ArrowRight className="size-5" aria-hidden />
                </>
              )}
            </button>

            <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Không cần đăng nhập hay đăng ký tài khoản. Thông tin chỉ dùng để cá nhân hoá lời chào
              và cách học, lưu ngay trên máy chủ HuscStudy của em.
            </p>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Đã hoàn tất khảo sát trước đó?{" "}
            <Link href="/thu-vien" className="font-semibold text-brand underline-offset-4 hover:underline">
              Vào thẳng thư viện
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
