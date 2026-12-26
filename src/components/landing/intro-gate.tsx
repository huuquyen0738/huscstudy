"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  MessageCircleQuestion,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/logo";

const STORAGE_KEY = "husc-intro-seen";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Lộ trình 5 bước",
    text: "Mở đầu, giảng giải, ví dụ, câu hỏi rồi tóm tắt — luôn bám tài liệu.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Hỏi đáp & phân tích AI",
    text: "Trả lời bám sát tài liệu, luôn kèm số trang nguồn.",
  },
  {
    icon: RotateCcw,
    title: "Nhớ lâu với ôn tập",
    text: "3 câu kiểm tra giải thích ngay, ôn lại sau 1 · 3 · 7 ngày.",
  },
] as const;

function rememberSeen() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* trình duyệt chặn sessionStorage — vẫn cho vào bình thường */
  }
}

export function IntroGate() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const enterRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      /* bỏ qua */
    }
    if (seen) {
      const hideTimer = window.setTimeout(() => setVisible(false), 0);
      return () => window.clearTimeout(hideTimer);
    }
    const focusTimer = window.setTimeout(() => {
      enterRef.current?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(focusTimer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  const dismiss = useCallback(
    (remember: boolean) => {
      if (leaving) return;
      if (remember) rememberSeen();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setVisible(false);
        return;
      }
      setLeaving(true);
      closeTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        setLeaving(false);
        closeTimerRef.current = null;
      }, 460);
    },
    [leaving],
  );

  useEffect(() => {
    if (!visible || leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss(true);
        return;
      }
      if (e.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeEl = document.activeElement;
      if (e.shiftKey && (activeEl === first || !root.contains(activeEl))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (activeEl === last || !root.contains(activeEl))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, leaving, dismiss]);

  if (!visible) return null;

  return (
    <div
      ref={dialogRef}
      className="intro-gate"
      data-intro-gate=""
      data-leaving={leaving ? "true" : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      aria-describedby="intro-desc"
    >
      <div className="intro-backdrop" aria-hidden="true">
        <div className="intro-aurora intro-aurora-a" />
        <div className="intro-aurora intro-aurora-b" />
        <div className="intro-grid-lines" />
      </div>

      <button
        type="button"
        onClick={() => dismiss(true)}
        className="intro-skip"
        aria-label="Bỏ qua phần giới thiệu và vào trang web"
      >
        <X className="size-4" aria-hidden="true" />
        <span>Bỏ qua</span>
      </button>

      <div className="intro-shell">
        <div className="intro-card">
          <div className="intro-brand intro-reveal" style={{ animationDelay: "60ms" }}>
            <span className="intro-logo">
              <LogoMark className="size-10 sm:size-11" />
            </span>
            <span className="intro-badge">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Giới thiệu EduFlow
            </span>
          </div>

          <h2
            id="intro-title"
            className="intro-title intro-reveal"
            style={{ animationDelay: "120ms" }}
          >
            Biến tài liệu dài dòng thành{" "}
            <span className="italic text-brand">một lộ trình học ngắn gọn.</span>
          </h2>

          <p
            id="intro-desc"
            className="intro-desc intro-reveal"
            style={{ animationDelay: "180ms" }}
          >
            EduFlow biến PDF, DOCX, PPTX hay TXT thành bài giảng 5 bước có thầy Minh hoặc cô My
            vừa nói vừa viết bảng — kèm kiểm tra nhanh, hỏi đáp bám tài liệu và lịch ôn tập
            1 · 3 · 7 ngày.
          </p>

          <ul className="intro-features" aria-label="Điểm nổi bật">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <li
                  key={feature.title}
                  className="intro-feature intro-reveal"
                  style={{ animationDelay: `${240 + index * 60}ms` }}
                >
                  <span className="intro-feature-icon">
                    <Icon className="size-[17px]" aria-hidden="true" />
                  </span>
                  <span className="intro-feature-copy">
                    <span className="intro-feature-title">{feature.title}</span>
                    <span className="intro-feature-text">{feature.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="intro-cta intro-reveal" style={{ animationDelay: "430ms" }}>
            <button
              ref={enterRef}
              type="button"
              onClick={() => dismiss(true)}
              className="intro-enter-btn"
            >
              Vào trang web
              <ArrowRight className="size-4.5" aria-hidden="true" />
            </button>
            <Link
              href="/thu-vien"
              onClick={() => {
                rememberSeen();
                setVisible(false);
              }}
              className="intro-learn-btn"
            >
              Vào học ngay
            </Link>
          </div>

          <p className="intro-note intro-reveal" style={{ animationDelay: "500ms" }}>
            Không cần đăng nhập · Miễn phí · Không giới hạn lượt tải
          </p>
        </div>
      </div>
    </div>
  );
}
