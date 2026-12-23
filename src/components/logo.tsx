import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("size-9 shrink-0", className)}
      role="img"
      aria-label="HuscStudy"
    >
      <rect x="1" y="1" width="38" height="38" rx="12" fill="#0b6ed0" />
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11.5"
        fill="none"
        stroke="#f6c66d"
        strokeOpacity="0.28"
      />
      {/* Cuốn sách mở */}
      <path
        d="M9 26.2c3.9-1.7 7.6-1.7 11 0V13.4c-3.4-1.7-7.1-1.7-11 0v12.8Z"
        fill="#fff8e8"
      />
      <path
        d="M31 26.2c-3.9-1.7-7.6-1.7-11 0V13.4c3.4-1.7 7.1-1.7 11 0v12.8Z"
        fill="#f0e2c6"
      />
      <path d="M20 13.4v12.8" stroke="#0b6ed0" strokeOpacity="0.35" strokeWidth="1.3" />
      <path
        d="M12.2 17.2c1.8-.5 3.5-.5 5.2-.1M12.2 20.4c1.8-.5 3.5-.5 5.2-.1M22.6 17.1c1.7-.4 3.4-.4 5.2.1M22.6 20.3c1.7-.4 3.4-.4 5.2.1"
        stroke="#0b6ed0"
        strokeOpacity="0.42"
        strokeWidth="1.25"
        strokeLinecap="round"
        fill="none"
      />
      {/* Tia sáng học tập */}
      <path
        d="M29.6 6.4l1.15 2.55 2.55 1.15-2.55 1.15-1.15 2.55-1.15-2.55-2.55-1.15 2.55-1.15 1.15-2.55Z"
        fill="#f0b455"
      />
      <circle cx="10.4" cy="10.2" r="1.4" fill="#f0b455" fillOpacity="0.75" />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  subtitle,
}: {
  className?: string;
  href?: string;
  subtitle?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-xl", className)}
      aria-label="HuscStudy — về trang chủ"
    >
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.32rem] font-semibold tracking-[-0.02em] text-ink">
          Husc<span className="font-medium italic text-brand">Study</span>
        </span>
        {subtitle ? (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
