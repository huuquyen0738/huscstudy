import Link from "next/link";
import { ArrowLeft, BookOpen, Compass, Home } from "lucide-react";
import { Logo } from "@/components/logo";
import { Teacher } from "@/components/teacher";
import { ThemeToggle } from "@/components/theme-toggle";

export default function NotFound() {
  return (
    <div className="paper-texture flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 pb-16 pt-4 sm:px-6">
        <div className="relative w-full overflow-hidden rounded-[32px] border border-line bg-surface shadow-[0_30px_70px_-40px_rgb(var(--shadow)/0.5)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "radial-gradient(600px 280px at 88% 0%, rgba(226,162,59,0.18), transparent 70%), radial-gradient(520px 300px at 0% 100%, rgba(9, 86, 158,0.1), transparent 70%)",
            }}
            aria-hidden
          />
          <div className="relative grid gap-6 px-6 py-10 sm:px-10 sm:py-12 md:grid-cols-[1.15fr_0.85fr] md:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                <Compass className="size-3.5" aria-hidden />
                Lạc đường rồi em ơi
              </p>
              <p className="mt-5 font-serif text-[4.4rem] font-semibold leading-none tracking-[-0.04em] text-brand sm:text-[5.5rem]">
                404
              </p>
              <h1 className="mt-3 font-serif text-[1.7rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.05rem]">
                Trang này không có trong giáo án của thầy
              </h1>
              <p className="mt-2.5 max-w-md text-[0.95rem] leading-relaxed text-ink-2">
                Có thể đường dẫn đã thay đổi, hoặc bài học này đã bị xoá khỏi thư viện. Em quay về
                thư viện để chọn bài khác nhé — thầy vẫn đang đợi em ở lớp.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <Link
                  href="/thu-vien"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
                >
                  <BookOpen className="size-4" aria-hidden />
                  Về thư viện
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
                >
                  <Home className="size-4" aria-hidden />
                  Trang chủ
                </Link>
              </div>

              <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted">
                <ArrowLeft className="size-3.5" aria-hidden />
                Em có thể bấm nút quay lại trên trình duyệt để về trang vừa xem.
              </p>
            </div>

            <div className="relative mx-auto flex h-64 w-full max-w-[280px] items-end justify-center sm:h-72">
              <div
                className="absolute inset-x-2 bottom-0 h-44 rounded-[26px] border-[6px] border-board-frame bg-board shadow-inner"
                aria-hidden
              >
                <div className="flex h-full flex-col items-center justify-center px-4 text-center text-chalk">
                  <span className="font-hand text-[1.35rem] leading-tight text-chalk-accent">
                    “Không tìm thấy bài”
                  </span>
                  <span className="mt-2 font-hand text-[1.05rem] leading-snug text-chalk-muted">
                    Nhưng thầy thì luôn ở đây!
                  </span>
                </div>
              </div>
              <Teacher
                decorative
                speaking={false}
                gesture="think"
                className="pointer-events-none relative z-10 -mb-2 h-56 w-auto drop-shadow-[0_16px_18px_rgba(0,0,0,0.22)] sm:h-60"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
