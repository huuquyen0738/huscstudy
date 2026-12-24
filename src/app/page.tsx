import Link from "next/link";
import { ArrowRight, Clock3, Gift, Github, PlayCircle, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { IntroGate } from "@/components/landing/intro-gate";
import { LandingDock } from "@/components/landing/landing-dock";
import { HeroVisual } from "@/components/landing/hero-visual";
import { DemoSection, FeaturesSection, HowItWorks, TrustStrip } from "@/components/landing/sections";
import { FaqSection, FinalCta, LandingFooter, SampleLibrarySection } from "@/components/landing/lower";
import { APK_URL, REPO_URL } from "@/lib/site-links";

export default function LandingPage() {
  return (
    <>
      <IntroGate />
      <div className="paper-texture flex min-h-dvh flex-col pb-24 lg:pb-0">
        {/* ───────── Thanh điều hướng kính lỏng ───────── */}
        <header className="glass-surface sticky top-0 z-50 border-b border-line/70">
          <div className="relative mx-auto flex h-17 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Logo />
            <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
              <LandingDock variant="bar" />
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/thu-vien"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_24px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover sm:px-5"
              >
                <span className="hidden sm:inline">Bắt đầu học</span>
                <span className="sm:hidden">Học ngay</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">
        {/* ───────── Hero ───────── */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute -right-32 -top-32 size-[480px] rounded-full bg-accent/18 blur-3xl" />
            <div className="absolute -left-40 top-40 size-[420px] rounded-full bg-brand/10 blur-3xl" />
            <svg
              className="absolute right-[6%] top-24 hidden h-40 w-40 text-brand/10 lg:block"
              viewBox="0 0 160 160"
              fill="none"
            >
              <circle cx="80" cy="80" r="74" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 8" />
              <circle cx="80" cy="80" r="50" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-6 lg:px-8 lg:pb-24 lg:pt-20">
            <div className="anim-fade-up">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent-soft px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-accent-ink">
                <Sparkles className="size-3.5" aria-hidden />
                Gia sư tài liệu thông minh
              </span>
              <h1 className="mt-5 font-serif text-[2.45rem] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[3.5rem] lg:text-[4.05rem] xl:text-[4.5rem]">
                Tài liệu khô khan,
                <br />
                hoá thành{" "}
                <span className="brush-underline italic text-brand">bài giảng</span>
                <br />
                có thầy kèm cặp.
              </h1>
              <p className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-ink-2 sm:text-lg">
                Tải lên một tệp PDF, DOCX, PPTX hay TXT — HuscStudy tự soạn bài giảng 5 bước, có
                thầy Husc vừa nói vừa viết bảng, câu hỏi kiểm tra giải thích tức thì và lịch ôn tập
                nhắc đúng lúc em cần nhớ.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/thu-vien"
                  className="group inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-primary px-7 text-base font-semibold text-primary-ink shadow-[0_22px_38px_-20px_rgba(9, 86, 158,0.85)] transition hover:bg-primary-hover active:scale-[0.98]"
                >
                  Bắt đầu học miễn phí
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <a
                  href="#xem-thu"
                  className="glass-chip inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-line/80 bg-surface/60 px-6 text-base font-semibold text-ink transition hover:border-brand/40 hover:bg-surface/85"
                >
                  <PlayCircle className="size-5 text-brand" aria-hidden />
                  Xem thầy giảng thử
                </a>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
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
                  Mã nguồn trên GitHub
                </a>
              </div>

              <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-ink-2">
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-brand" aria-hidden />
                  Không cần đăng nhập
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-4 text-brand" aria-hidden />
                  Khảo sát 30 giây
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Gift className="size-4 text-brand" aria-hidden />
                  Tặng 2 tài liệu mẫu
                </li>
              </ul>
            </div>

            <div className="anim-fade-up" style={{ animationDelay: "140ms" }}>
              <HeroVisual />
            </div>
          </div>
        </section>

        <TrustStrip />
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
