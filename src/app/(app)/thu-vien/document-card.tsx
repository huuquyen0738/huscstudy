"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Clock3,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { DocCover } from "@/components/doc-cover";
import { docHref, lessonHref } from "@/lib/paths";
import type { DocumentSummaryDTO } from "@/lib/types";
import { cn, formatMinutes, formatRelativeDate, pct } from "@/lib/utils";

export function DocumentCard({
  doc,
  menuOpen,
  busy,
  onMenuToggle,
  onRename,
  onDelete,
  onRetry,
}: {
  doc: DocumentSummaryDTO;
  menuOpen: boolean;
  busy: boolean;
  onMenuToggle: () => void;
  onRename: () => void;
  onDelete: () => void;
  onRetry: () => void;
}) {
  const href = docHref(doc.id);
  const percent = doc.lessonCount > 0 ? pct(doc.completedCount, doc.lessonCount) : 0;
  const allDone = doc.status === "ready" && doc.lessonCount > 0 && doc.completedCount >= doc.lessonCount;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_16px_36px_-30px_rgb(var(--shadow)/0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-[0_26px_46px_-30px_rgb(var(--shadow)/0.5)]",
        menuOpen && "z-30",
      )}
    >
      {/* Bìa */}
      <Link href={href} className="relative block focus-visible:outline-offset-4" aria-label={`Mở tài liệu ${doc.title}`}>
        <DocCover coverIndex={doc.coverIndex} fileType={doc.fileType} className="h-36 w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {doc.status === "ready" ? (
            <>
              <span className="size-1.5 rounded-full bg-[#8ee6c7]" aria-hidden />
              Sẵn sàng
            </>
          ) : doc.status === "processing" ? (
            <>
              <Loader2 className="size-3 animate-spin" aria-hidden />
              Đang soạn bài…
            </>
          ) : (
            <>
              <AlertTriangle className="size-3 text-[#ffc7b8]" aria-hidden />
              Chưa soạn được
            </>
          )}
        </span>
        {doc.isSample ? (
          <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-[#ffe3b0] backdrop-blur-sm">
            Tài liệu mẫu
          </span>
        ) : null}
      </Link>

      {/* Nút menu */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onMenuToggle();
        }}
        className="absolute right-3 top-3 z-20 inline-flex size-8 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55"
        aria-label={`Tuỳ chọn cho tài liệu ${doc.title}`}
        aria-expanded={menuOpen}
        style={doc.isSample ? { top: "2.9rem" } : undefined}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {menuOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-20 cursor-default"
            onClick={onMenuToggle}
            aria-label="Đóng menu tuỳ chọn"
            tabIndex={-1}
          />
          <div className="anim-pop-in absolute right-3 top-[5.4rem] z-30 w-44 rounded-xl border border-line bg-surface p-1.5 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.35)]">
            <button
              type="button"
              onClick={() => {
                onMenuToggle();
                onRename();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
            >
              <Pencil className="size-4" aria-hidden />
              Đổi tên tài liệu
            </button>
            <button
              type="button"
              onClick={() => {
                onMenuToggle();
                onDelete();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-danger transition hover:bg-danger-soft"
            >
              <Trash2 className="size-4" aria-hidden />
              Xoá tài liệu
            </button>
          </div>
        </>
      ) : null}

      {/* Nội dung */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
          <span>{formatRelativeDate(doc.updatedAt)}</span>
          <span className="size-1 rounded-full bg-line-strong" aria-hidden />
          <span className="truncate">{doc.fileName}</span>
        </div>
        <h3 className="mt-2 font-serif text-[1.2rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
          <Link href={href} className="line-clamp-2 transition-colors hover:text-brand">
            {doc.title}
          </Link>
        </h3>

        {doc.status === "processing" ? (
          <div className="mt-4 flex flex-1 flex-col">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin text-brand" aria-hidden />
                {doc.processingLabel || "Đang xử lý…"}
              </span>
              <span className="tabular-nums text-brand">{doc.progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="progress-stripes h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${Math.max(6, doc.progress)}%` }}
              />
            </div>
            <div className="mt-4 flex items-center gap-1.5" aria-hidden>
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    step <= doc.processingStep ? "bg-primary" : "bg-surface-3",
                  )}
                />
              ))}
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 pt-4">
              <span className="text-xs text-muted">Thường mất 15–30 giây</span>
              <Link
                href={href}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:gap-2"
              >
                Xem tiến trình
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        ) : doc.status === "error" ? (
          <div className="mt-4 flex flex-1 flex-col">
            <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-[13px] font-medium leading-relaxed text-danger">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="line-clamp-3">{doc.errorMessage || "Không soạn được bài giảng từ tệp này."}</span>
            </div>
            <div className="mt-auto flex items-center gap-2 pt-4">
              <button
                type="button"
                onClick={onRetry}
                disabled={busy}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
                Thử lại
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line px-3.5 text-sm font-semibold text-ink-2 transition hover:border-danger/40 hover:text-danger"
              >
                <Trash2 className="size-4" aria-hidden />
                Xoá
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" aria-hidden />
                {doc.lessonCount} bài giảng
              </span>
              {doc.pageCount > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5" aria-hidden />
                  {formatMinutes(doc.totalMinutes)}
                </span>
              ) : null}
              {doc.pageCount > 0 ? <span>{doc.pageCount} trang</span> : null}
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-muted">Tiến độ học</span>
                <span className={cn("tabular-nums", allDone ? "text-success" : "text-ink-2")}>
                  {doc.completedCount}/{doc.lessonCount} bài{allDone ? " • Hoàn thành" : ""}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-500", allDone ? "bg-accent" : "bg-primary")}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="mt-auto flex items-center gap-2 pt-4">
              <Link
                href={href}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line px-3.5 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
              >
                Lộ trình
              </Link>
              {doc.nextLessonId ? (
                <Link
                  href={lessonHref(doc.nextLessonId)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
                >
                  {doc.completedCount === 0 ? (
                    <>
                      <Play className="size-3.5" fill="currentColor" aria-hidden />
                      Bắt đầu học
                    </>
                  ) : allDone ? (
                    <>
                      Học lại
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  ) : (
                    <>
                      Học tiếp
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </Link>
              ) : (
                <Link
                  href={href}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
                >
                  Xem tài liệu
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
