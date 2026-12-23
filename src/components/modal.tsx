"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Hộp thoại chung: nền mờ, đóng bằng Escape, khoá cuộn nền, đưa tiêu điểm vào trong. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
  hideClose = false,
  closeOnOverlay = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  hideClose?: boolean;
  closeOnOverlay?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        "input, textarea, select, button:not([disabled])",
      );
      focusable?.focus();
    }, 60);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng hộp thoại"
        className="anim-fade-in fixed inset-0 bg-black/50 backdrop-blur-[3px]"
        onClick={() => {
          if (closeOnOverlay) onClose();
        }}
      />
      <div
        ref={panelRef}
        className={cn(
          "anim-pop-in glass-panel relative z-10 w-full rounded-t-[28px] sm:rounded-[28px]",
          className ?? "max-w-md",
        )}
      >
        {title || !hideClose ? (
          <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <div className="min-w-0">
              {title ? (
                <h2 className="font-serif text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
              ) : null}
            </div>
            {hideClose ? null : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink"
                aria-label="Đóng"
              >
                <X className="size-5" aria-hidden />
              </button>
            )}
          </div>
        ) : null}
        <div className="px-5 pb-6 pt-2 sm:px-6">{children}</div>
      </div>
    </div>
  );
}
