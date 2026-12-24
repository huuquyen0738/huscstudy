"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, RefreshCw, TriangleAlert } from "lucide-react";

/** Trạng thái đang tải dùng chung cho các trang mở dữ liệu phía trình duyệt. */
export function PageLoading({ label = "Đang mở nội dung…" }: { label?: string }) {
  return (
    <div
      className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 text-center"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Loader2 className="size-6 animate-spin" aria-hidden />
      </span>
      <p className="text-sm font-medium text-ink-2">{label}</p>
    </div>
  );
}

/** Trạng thái lỗi / không tìm thấy dùng chung cho các trang mở dữ liệu phía trình duyệt. */
export function PageMessage({
  title,
  message,
  onRetry,
  backHref = "/thu-vien",
  backLabel = "Về thư viện",
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-lg flex-col items-center justify-center px-4">
      <div className="w-full rounded-[28px] border border-line bg-surface p-7 text-center shadow-[0_24px_50px_-36px_rgba(9,86,158,0.45)]">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">{message}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
            >
              <RefreshCw className="size-4" aria-hidden />
              Thử tải lại
            </button>
          ) : null}
          <Link
            href={backHref}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
