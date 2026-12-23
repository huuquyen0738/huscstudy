"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronRight,
  Lightbulb,
  Library,
  Menu,
  Plus,
  RotateCcw,
  Settings,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { UploadDialog } from "@/components/upload-dialog";
import { apiGet, onDueRefresh, onOpenUpload } from "@/lib/client";
import { LEARNER_TYPE_LABELS } from "@/lib/constants";
import type { TodayReviewsDTO, UserPublic } from "@/lib/types";
import { cn, initialsOf } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Library;
  match: (path: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/thu-vien",
    label: "Thư viện",
    icon: Library,
    match: (p) => p.startsWith("/thu-vien") || p.startsWith("/tai-lieu") || p.startsWith("/bai-hoc"),
  },
  {
    href: "/on-tap",
    label: "Ôn tập",
    icon: RotateCcw,
    match: (p) => p.startsWith("/on-tap"),
  },
  {
    href: "/tien-do",
    label: "Tiến độ",
    icon: BarChart3,
    match: (p) => p.startsWith("/tien-do"),
  },
  {
    href: "/cai-dat",
    label: "Cài đặt",
    icon: Settings,
    match: (p) => p.startsWith("/cai-dat"),
  },
];

function profileSubtitle(user: UserPublic): string {
  if (user.learnerType === "student") {
    return user.major ? `Sinh viên ${user.grade} • ${user.major}` : `Sinh viên ${user.grade}`;
  }
  return `Học sinh ${user.grade}`;
}

export function AppShell({
  user,
  initialDue,
  dailyLimit,
  maxFileMb,
  children,
}: {
  user: UserPublic;
  initialDue: number;
  dailyLimit: number;
  maxFileMb: number;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [due, setDue] = useState(initialDue);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const refreshDue = useCallback(async () => {
    try {
      const data = await apiGet<TodayReviewsDTO>("/api/reviews/today");
      setDue(data.totalDue);
    } catch {
      /* bỏ qua lỗi mạng khi cập nhật huy hiệu */
    }
  }, []);

  // Đồng bộ số câu đến hạn khi máy chủ gửi giá trị mới (sau router.refresh).
  const [prevInitialDue, setPrevInitialDue] = useState(initialDue);
  if (prevInitialDue !== initialDue) {
    setPrevInitialDue(initialDue);
    setDue(initialDue);
  }

  // Đóng ngăn kéo điều hướng mỗi khi đổi trang.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    const offUpload = onOpenUpload(() => setUploadOpen(true));
    const offDue = onDueRefresh(() => {
      void refreshDue();
    });
    return () => {
      offUpload();
      offDue();
    };
  }, [refreshDue]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const handleUploaded = useCallback(
    (docId: string) => {
      setUploadOpen(false);
      router.push(`/tai-lieu/${docId}`);
      router.refresh();
    },
    [router],
  );

  const navList = (onNavigate?: () => void, variant: "side" | "drawer" = "side") => (
    <nav className="space-y-1" aria-label="Điều hướng chính">
      {NAV_ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-ink shadow-[0_10px_20px_-12px_rgba(9, 86, 158,0.8)]"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink",
            )}
          >
            <item.icon className={cn("size-[18px] shrink-0", active ? "" : "text-muted group-hover:text-brand")} aria-hidden />
            <span className="flex-1">{item.label}</span>
            {item.href === "/on-tap" && due > 0 ? (
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
                  active ? "bg-white/20 text-primary-ink" : "bg-accent text-accent-ink",
                )}
              >
                {due > 9 ? "9+" : due}
              </span>
            ) : null}
            {variant === "drawer" ? (
              <ChevronRight className={cn("size-4", active ? "opacity-70" : "text-muted")} aria-hidden />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="paper-texture min-h-dvh">
      {/* ───────── Sidebar (desktop) ───────── */}
      <aside className="glass-surface fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-line px-4 pb-5 pt-5 lg:flex">
        <div className="flex items-center justify-between gap-2 px-1">
          <Logo href="/thu-vien" />
          <ThemeToggle className="size-9" />
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_14px_26px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99]"
        >
          <Plus className="size-[18px]" aria-hidden />
          Tải tài liệu lên
        </button>

        <div className="mt-7 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          Học tập
        </div>
        <div className="mt-2">{navList()}</div>

        <div className="mt-auto space-y-3">
          {/* Thẻ mách nhỏ */}
          <div className="glass-chip relative overflow-hidden rounded-2xl border border-line/80 bg-surface-2/80 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
              <Lightbulb className="size-3.5" aria-hidden />
              Mách nhỏ từ HuscStudy
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
              Học xong phần giảng, em làm ngay 3 câu kiểm tra — nhớ lâu hơn tới 40% so với chỉ đọc lại.
            </p>
            <span className="pointer-events-none absolute -bottom-3 -right-2 size-16 rounded-full bg-accent/20 blur-xl" aria-hidden />
          </div>

          <Link
            href="/cai-dat"
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition",
              pathname.startsWith("/cai-dat")
                ? "border-brand/40 bg-brand-soft"
                : "border-line bg-surface hover:border-line-strong hover:bg-surface-2",
            )}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-bold text-accent-ink">
              {initialsOf(user.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{user.name}</span>
              <span className="mt-0.5 block truncate text-[11px] text-muted">{profileSubtitle(user)}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
          </Link>
        </div>
      </aside>

      {/* ───────── Topbar (mobile) ───────── */}
      <header className="glass-surface sticky top-0 z-40 border-b border-line lg:hidden">
        <div className="flex h-15 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink"
              aria-label="Mở menu"
            >
              <Menu className="size-5" aria-hidden />
            </button>
            <Logo href="/thu-vien" />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-ink transition hover:bg-primary-hover"
              aria-label="Tải tài liệu lên"
            >
              <Plus className="size-5" aria-hidden />
            </button>
            <ThemeToggle className="size-10" />
          </div>
        </div>
      </header>

      {/* ───────── Drawer (mobile) ───────── */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu điều hướng">
          <button
            type="button"
            className="anim-fade-in absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Đóng menu"
          />
          <div className="glass-surface anim-fade-in absolute inset-y-0 left-0 flex w-[290px] max-w-[86vw] flex-col rounded-r-[28px] border-r border-line px-4 pb-5 pt-4 shadow-2xl">
            <div className="flex items-center justify-between px-1">
              <Logo href="/thu-vien" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2"
                aria-label="Đóng menu"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            <Link
              href="/cai-dat"
              className="mt-5 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 px-3 py-3"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-bold text-accent-ink">
                {initialsOf(user.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{user.name}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">{profileSubtitle(user)}</span>
              </span>
            </Link>

            <div className="mt-5">{navList(() => setDrawerOpen(false), "drawer")}</div>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setUploadOpen(true);
              }}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
            >
              <Plus className="size-[18px]" aria-hidden />
              Tải tài liệu lên
            </button>

            <div className="mt-auto flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-xs text-muted">
              <LogoMark className="size-6" />
              <span>
                {LEARNER_TYPE_LABELS[user.learnerType]} • {profileSubtitle(user)}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* ───────── Nội dung chính ───────── */}
      <div className="lg:pl-[264px]">
        <main className="mx-auto w-full max-w-[1280px] px-4 pb-32 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          <div key={pathname} className="anim-page">
            {children}
          </div>
        </main>
      </div>

      {/* ───────── Bottom nav (mobile) — dải kính nổi ───────── */}
      <nav
        className="glass-panel fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[26px] p-1.5 lg:hidden"
        aria-label="Điều hướng nhanh"
      >
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 rounded-[19px] py-2 text-[10.5px] font-semibold transition-all duration-300",
                  active
                    ? "bg-brand-soft text-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
                    : "text-muted hover:bg-surface-2/70 hover:text-ink",
                )}
              >
                <span className="relative">
                  <item.icon className="size-[21px]" aria-hidden />
                  {item.href === "/on-tap" && due > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-ink shadow-sm">
                      {due > 9 ? "9+" : due}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={handleUploaded}
        maxFileMb={maxFileMb}
        dailyLimit={dailyLimit}
        usedToday={user.usage.docsProcessed}
      />
    </div>
  );
}
