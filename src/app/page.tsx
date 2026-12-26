import Link from "next/link";
import { ArrowRight, Github, PlayCircle, Smartphone } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { IntroGate } from "@/components/landing/intro-gate";
import { LandingDock } from "@/components/landing/landing-dock";
import { HeroVisual } from "@/components/landing/hero-visual";
import { DemoSection, FeaturesSection, HowItWorks } from "@/components/landing/sections";
import { FaqSection, FinalCta, LandingFooter, SampleLibrarySection } from "@/components/landing/lower";
import { APP_TAGLINE } from "@/lib/constants";
import { APK_URL, REPO_URL } from "@/lib/site-links";

export default function LandingPage() {
  return (
    <>
      <IntroGate />
      <div className="paper-texture flex min-h-dvh flex-col pb-24 lg:pb-0">
        {/* ───────── Thanh điều hướng kính lỏng ───────── */}
        <header className="glass-surface sticky top-0 z-50 border-b border-line/60">
          <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Logo />
            <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
              <LandingDock variant="bar" />
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/thu-vien"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_24px_-14px_rgba(9,86,158,0.9)] transition hover:bg-primary-hover sm:px-5"
              >
                Vào học
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* ───────── Hero ───────── */}
          <section className="relative overflow-hidden">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[540px] bg-[radial-gradient(60%_70%_at_78%_8%,rgba(11,110,208,0.10),transparent_70%),radial-gradient(45%_60%_at_8%_30%,rgba(240,169,46,0.09),transparent_70%)]"
              aria-hidden
            />

            <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-8 lg:pb-24 lg:pt-20">
              <div className="anim-fade-up">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand backdrop-blur">
                  <span className="size-1.5 rounded-full bg-brand" aria-hidden />
                  {APP_TAGLINE}
                </span>
                <h1 className="mt-6 font-serif text-[2.45rem] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[3.35rem] lg:text-[3.65rem]">
                  Tài liệu dài dòng,
                  <br />
                  hoá thành{" "}
                  <span className="brush-underline italic text-brand">lộ trình học</span>
                  <br />
                  ngắn gọn.
                </h1>
                <p className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-ink-2 sm:text-lg">
                  EduFlow biến PDF, DOCX, PPTX hay TXT thành bài giảng 5 bước có thầy Minh hoặc cô
                  My vừa nói vừa viết bảng — kèm kiểm tra nhanh, hỏi đáp bám tài liệu và lịch ôn
                  1 · 3 · 7 ngày.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/thu-vien"
                    className="group inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-primary px-7 text-base font-semibold text-primary-ink shadow-[0_22px_38px_-20px_rgba(9,86,158,0.85)] transition hover:bg-primary-hover active:scale-[0.98]"
                  >
                    Bắt đầu học miễn phí
                    <ArrowRight
                      className="size-5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                  <a
                    href="#xem-thu"
                    className="glass-chip inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-line/80 bg-surface/60 px-6 text-base font-semibold text-ink transition hover:border-brand/40 hover:bg-surface/85"
                  >
                    <PlayCircle className="size-5 text-brand" aria-hidden />
                    Xem giảng thử
                  </a>
                </div>

                <p className="mt-5 text-sm text-muted">
                  Không cần đăng nhập · Khảo sát 30 giây · Tặng sẵn 2 tài liệu mẫu
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  <a
                    href={APK_URL}
                    className="inline-flex items-center gap-1.5 font-semibold text-brand underline decoration-brand/30 underline-offset-4 transition hover:decoration-brand"
                  >
                    <Smartphone className="size-4" aria-hidden />
                    Tải app Android (APK)
                  </a>
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-ink-2 transition hover:text-brand"
                  >
                    <Github className="size-4" aria-hidden />
                    Mã nguồn GitHub
                  </a>
                </div>
              </div>

              <div className="anim-fade-up" style={{ animationDelay: "120ms" }}>
                <HeroVisual />
              </div>
            </div>
          </section>

          <HowItWorks />
          <DemoSection />
          <FeaturesSection />
          <SampleLibrarySection />
          <FaqSection />
          <FinalCta />
        </main>

        <LandingFooter />

        {/* ───────── Dock nổi trên mobile / tablet ───────── */}
        <div className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:hidden">
          <div className="w-full max-w-[440px]">
            <LandingDock variant="dock" />
          </div>
        </div>
      </div>
    </>
  );
}
