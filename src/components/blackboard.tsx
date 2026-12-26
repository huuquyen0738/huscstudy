"use client";

import type { ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  HelpCircle,
  Lightbulb,
  ListChecks,
  ListOrdered,
  PencilLine,
  Sigma,
  Sparkles,
  Check,
  type LucideIcon,
} from "lucide-react";
import type { BoardKind, BoardNote } from "@/lib/types";
import { cn } from "@/lib/utils";

const KIND_META: Record<
  BoardKind,
  { label: string; icon: LucideIcon; tone: string; underline: string }
> = {
  hook: {
    label: "Câu hỏi mở đầu",
    icon: Sparkles,
    tone: "text-chalk-accent",
    underline: "#f6c66d",
  },
  agenda: {
    label: "Hôm nay học gì?",
    icon: ListOrdered,
    tone: "text-chalk-mint",
    underline: "#93dcc3",
  },
  point: {
    label: "Từ tài liệu",
    icon: Lightbulb,
    tone: "text-chalk-mint",
    underline: "#93dcc3",
  },
  example: {
    label: "Ví dụ minh hoạ",
    icon: PencilLine,
    tone: "text-chalk-accent",
    underline: "#f6c66d",
  },
  question: {
    label: "Dừng lại suy nghĩ",
    icon: HelpCircle,
    tone: "text-chalk-pink",
    underline: "#f3a892",
  },
  summary: {
    label: "Tóm tắt bài học",
    icon: ListChecks,
    tone: "text-chalk-accent",
    underline: "#f6c66d",
  },
  bridge: {
    label: "Cầu nối sang bài sau",
    icon: ArrowRight,
    tone: "text-chalk-mint",
    underline: "#93dcc3",
  },
  formula: {
    label: "Công thức",
    icon: Sigma,
    tone: "text-chalk-accent",
    underline: "#f6c66d",
  },
};

function ChalkTitle({
  title,
  underline,
  size = "md",
}: {
  title: string;
  underline: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <div className="relative inline-block max-w-full">
      <h3
        className={cn(
          "chalk-glow font-serif font-semibold leading-[1.18] tracking-[-0.01em] text-chalk break-words",
          size === "lg" && "text-[1.5rem] sm:text-4xl lg:text-[2.6rem]",
          size === "md" && "text-[1.36rem] sm:text-3xl lg:text-[2.05rem]",
          size === "sm" && "text-[1.16rem] sm:text-2xl",
        )}
      >
        {title}
      </h3>
      <svg
        viewBox="0 0 220 12"
        preserveAspectRatio="none"
        className="mt-1.5 h-2.5 w-[92%] opacity-80"
        aria-hidden
      >
        <path
          d="M3 8 C 42 3, 82 10, 118 6 S 184 3, 217 7"
          fill="none"
          stroke={underline}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function BulletLines({
  lines,
  highlightIndex,
  accent = "#93dcc3",
  size = "md",
}: {
  lines: string[];
  highlightIndex?: number;
  accent?: string;
  size?: "md" | "lg";
}) {
  return (
    <ul className="space-y-2.5 sm:space-y-3">
      {lines.map((line, i) => {
        const active = highlightIndex === i;
        return (
          <li
            key={i}
            className="anim-chalk-in flex items-start gap-2.5 sm:gap-3"
            style={{ animationDelay: `${90 + i * 110}ms` }}
          >
            <span
              className="mt-[0.62em] block h-[3px] w-4 shrink-0 rounded-full sm:w-5"
              style={{ backgroundColor: accent, opacity: active ? 1 : 0.65 }}
              aria-hidden
            />
            <span
              className={cn(
                "chalk-glow font-medium leading-snug break-words text-chalk/95",
                size === "lg" ? "text-[1.08rem] sm:text-xl lg:text-[1.35rem]" : "text-[0.94rem] sm:text-lg lg:text-[1.16rem]",
                active && "text-chalk-accent",
              )}
            >
              {line}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Chips({ chips, tone = "mint" }: { chips?: string[]; tone?: "mint" | "accent" }) {
  if (!chips || chips.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip, i) => (
        <span
          key={`${chip}-${i}`}
          className={cn(
            "anim-chalk-in inline-flex items-center gap-1 rounded-full border border-dashed px-2.5 py-1 font-hand text-[1.05rem] leading-none sm:text-[1.18rem]",
            tone === "accent"
              ? "border-chalk-accent/55 bg-chalk-accent/10 text-chalk-accent"
              : "border-chalk-mint/45 bg-chalk-mint/10 text-chalk-mint",
          )}
          style={{ animationDelay: `${220 + i * 80}ms` }}
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

function NoteBody({ note }: { note: BoardNote }) {
  const meta = KIND_META[note.kind] ?? KIND_META.point;
  const lines = note.lines ?? [];
  const badge = note.badge || meta.label;

  switch (note.kind) {
    case "hook":
      return (
        <div className="flex h-full flex-col items-center justify-center py-3 text-center">
          <span className={cn("inline-flex items-center gap-1.5 font-hand text-xl sm:text-2xl", meta.tone)}>
            <meta.icon className="size-4.5" aria-hidden />
            {note.subtitle || meta.label}
          </span>
          <h3 className="chalk-glow mt-2 max-w-[22ch] font-serif text-[1.5rem] font-semibold italic leading-[1.16] text-chalk sm:text-4xl lg:text-[2.75rem]">
            {note.title}
          </h3>
          <svg viewBox="0 0 220 12" preserveAspectRatio="none" className="mt-3 h-3 w-48 opacity-85" aria-hidden>
            <path d="M4 7 C 50 2, 96 11, 136 6 S 196 3, 216 8" fill="none" stroke={meta.underline} strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          {lines.length > 0 ? (
            <div className="mt-5 max-w-xl space-y-2">
              {lines.map((line, i) => (
                <p
                  key={i}
                  className="anim-chalk-in chalk-glow text-[0.96rem] font-medium leading-snug text-chalk/90 sm:text-lg lg:text-xl"
                  style={{ animationDelay: `${180 + i * 110}ms` }}
                >
                  {line}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      );

    case "agenda":
      return (
        <div className="flex h-full flex-col">
          <ChalkTitle title={note.title} underline={meta.underline} />
          <ol className="mt-5 space-y-3.5">
            {lines.map((line, i) => (
              <li
                key={i}
                className="anim-chalk-in flex items-start gap-3"
                style={{ animationDelay: `${90 + i * 120}ms` }}
              >
                <span className="chalk-glow mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-chalk-mint/70 font-serif text-xs font-bold text-chalk-mint sm:size-7 sm:text-sm">
                  {i + 1}
                </span>
                <span className="chalk-glow text-[0.94rem] font-medium leading-snug text-chalk sm:text-lg lg:text-[1.14rem]">
                  {line}
                </span>
              </li>
            ))}
          </ol>
          <Chips chips={note.chips} />
        </div>
      );

    case "example":
      return (
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-chalk-accent/15 px-2.5 py-1 font-hand text-lg sm:text-xl", meta.tone)}>
              <meta.icon className="size-4" aria-hidden />
              {badge}
            </span>
            {note.subtitle ? (
              <span className="font-serif text-sm italic text-chalk-muted sm:text-base">{note.subtitle}</span>
            ) : null}
          </div>
          {note.title ? <div className="mt-2.5"><ChalkTitle title={note.title} underline={meta.underline} size="md" /></div> : null}
          <div className="mt-4 flex flex-1 flex-col justify-center gap-2.5">
            {lines.map((line, i) => (
              <div
                key={i}
                className="anim-chalk-in flex items-start gap-2.5 rounded-xl border border-chalk/12 bg-black/10 px-3.5 py-2.5 sm:px-4 sm:py-3"
                style={{ animationDelay: `${150 + i * 140}ms` }}
              >
                <span className="mt-[0.45em] block size-2 shrink-0 rounded-full bg-chalk-accent" aria-hidden />
                <span className="font-hand text-[1.3rem] leading-snug text-chalk sm:text-[1.7rem] lg:text-[1.9rem]">
                  {line}
                </span>
              </div>
            ))}
          </div>
          <Chips chips={note.chips} tone="accent" />
        </div>
      );

    case "question":
      return (
        <div className="relative flex h-full flex-col justify-center">
          <span className="pointer-events-none absolute -top-2 right-0 font-serif text-[6.5rem] leading-none text-chalk/8 sm:text-[8.5rem]" aria-hidden>
            ?
          </span>
          <span className={cn("inline-flex items-center gap-1.5 font-hand text-lg sm:text-xl", meta.tone)}>
            <meta.icon className="size-4.5" aria-hidden />
            {badge}
          </span>
          <h3 className="chalk-glow relative mt-2 max-w-[26ch] font-serif text-[1.28rem] font-semibold italic leading-snug text-chalk sm:text-[1.75rem] lg:text-[2.05rem]">
            {note.question || note.title}
          </h3>
          {note.hint ? (
            <div
              className="anim-chalk-in mt-5 flex max-w-xl items-start gap-2.5 rounded-xl border border-dashed border-chalk-pink/55 bg-chalk-pink/10 px-3.5 py-2.5"
              style={{ animationDelay: "220ms" }}
            >
              <span className="shrink-0 font-hand text-lg text-chalk-pink sm:text-xl">Gợi ý:</span>
              <span className="pt-0.5 text-sm font-medium leading-snug text-chalk/90 sm:text-base">{note.hint}</span>
            </div>
          ) : null}
          <Chips chips={note.chips} />
        </div>
      );

    case "summary":
      return (
        <div className="flex h-full flex-col">
          <ChalkTitle title={note.title} underline={meta.underline} />
          <ul className="mt-4 space-y-3">
            {lines.map((line, i) => (
              <li
                key={i}
                className="anim-chalk-in flex items-start gap-3"
                style={{ animationDelay: `${100 + i * 130}ms` }}
              >
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-chalk-accent text-board-2">
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                </span>
                <span className="chalk-glow text-[0.98rem] font-medium leading-snug text-chalk sm:text-lg lg:text-[1.12rem]">
                  {line}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-1">
            <Chips chips={note.chips} tone="accent" />
          </div>
        </div>
      );

    case "bridge":
      return (
        <div className="flex h-full flex-col justify-center">
          <span className={cn("inline-flex items-center gap-1.5 font-hand text-lg sm:text-xl", meta.tone)}>
            <meta.icon className="size-4.5" aria-hidden />
            {badge}
          </span>
          <h3 className="chalk-glow mt-2 max-w-[26ch] font-serif text-[1.36rem] font-semibold leading-snug text-chalk sm:text-3xl lg:text-[2.2rem]">
            {note.title}
          </h3>
          {lines.length > 0 ? (
            <div className="mt-4">
              <BulletLines lines={lines} highlightIndex={note.highlightIndex} />
            </div>
          ) : null}
          <Chips chips={note.chips} />
        </div>
      );

    case "formula":
      return (
        <div className="flex h-full flex-col justify-center">
          <span className={cn("inline-flex items-center gap-1.5 font-hand text-lg sm:text-xl", meta.tone)}>
            <meta.icon className="size-4.5" aria-hidden />
            {badge}
          </span>
          {note.title ? <div className="mt-1.5"><ChalkTitle title={note.title} underline={meta.underline} size="sm" /></div> : null}
          <div className="anim-chalk-in mt-4 rounded-2xl border-2 border-dashed border-chalk-accent/55 bg-black/15 px-4 py-4 text-center">
            <div className="chalk-glow font-serif text-2xl font-semibold tracking-wide text-chalk-accent sm:text-3xl lg:text-[2.3rem]">
              {note.formula || note.title}
            </div>
            {note.spokenFormula ? (
              <div className="mt-1.5 font-hand text-lg text-chalk-muted sm:text-xl">{note.spokenFormula}</div>
            ) : null}
          </div>
          {lines.length > 0 ? (
            <div className="mt-4">
              <BulletLines lines={lines} highlightIndex={note.highlightIndex} accent="#f6c66d" />
            </div>
          ) : null}
          <Chips chips={note.chips} />
        </div>
      );

    case "point":
    default:
      return (
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-chalk/20 px-2.5 py-1 font-hand text-[1.05rem] leading-none sm:text-[1.18rem]", meta.tone)}>
              <meta.icon className="size-4" aria-hidden />
              {badge}
            </span>
            {note.subtitle ? (
              <span className="font-serif text-sm italic text-chalk-muted sm:text-[0.95rem]">{note.subtitle}</span>
            ) : null}
          </div>
          <div className="mt-3">
            <ChalkTitle title={note.title} underline={meta.underline} size={note.title.length > 26 ? "sm" : "md"} />
          </div>
          {lines.length > 0 ? (
            <div className="mt-4">
              <BulletLines lines={lines} highlightIndex={note.highlightIndex} accent={meta.underline} />
            </div>
          ) : null}
          <div className="mt-auto pt-3">
            <Chips chips={note.chips} tone="mint" />
          </div>
        </div>
      );
  }
}

export function Blackboard({
  note,
  noteKey,
  page,
  className,
  compact = false,
  caption,
}: {
  note: BoardNote;
  noteKey: string | number;
  page?: number;
  className?: string;
  compact?: boolean;
  /** Phụ đề / lời giảng đặt ngay trong bảng phấn để luôn đọc được trọn vẹn. */
  caption?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-[22px] p-2 pb-4 shadow-[0_26px_50px_-24px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] sm:p-2.5 sm:pb-5",
        className,
      )}
      style={{
        background:
          "linear-gradient(145deg, var(--board-frame) 0%, var(--board-frame-2) 48%, var(--board-frame) 100%)",
      }}
    >
      {/* Vít gỗ 4 góc */}
      {["left-3 top-3", "right-3 top-3", "left-3 bottom-6", "right-3 bottom-6"].map((pos) => (
        <span
          key={pos}
          className={cn(
            "absolute z-10 size-1.5 rounded-full bg-black/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]",
            pos,
          )}
          aria-hidden
        />
      ))}

      <div
        className={cn(
          "board-surface relative flex flex-col overflow-hidden rounded-[15px] shadow-[inset_0_2px_14px_rgba(0,0,0,0.55),inset_0_0_0_1px_rgba(255,255,255,0.06)]",
          compact ? "min-h-[230px] px-4 py-4 sm:px-5 sm:py-5" : "min-h-[176px] px-3.5 py-4 sm:min-h-[340px] sm:px-6 sm:py-6 lg:min-h-[380px] lg:px-8 lg:py-7 xl:min-h-[410px]",
        )}
      >
        {/* Vệt phấn mờ trang trí */}
        <svg className="pointer-events-none absolute -right-6 -top-8 h-40 w-40 text-chalk/8" viewBox="0 0 100 100" fill="none" aria-hidden>
          <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="2" strokeDasharray="4 7" />
          <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/20 to-transparent" aria-hidden />

        {page ? (
          <span className="absolute right-3 top-3 hidden items-center gap-1 rounded-full border border-chalk/15 bg-black/15 px-2 py-0.5 text-[11px] font-semibold text-chalk-muted sm:right-4 sm:top-4 sm:inline-flex">
            <BookOpen className="size-3" aria-hidden />
            Trang {page}
          </span>
        ) : null}

        <div key={noteKey} className="anim-chalk-in relative flex h-full flex-1 flex-col pr-2 sm:pr-10">
          <NoteBody note={note} />
        </div>

        {caption ? (
          <div className="relative z-10 mr-[15%] mt-4 hidden rounded-xl border border-chalk/15 bg-[#03182b]/70 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-[2px] sm:block">
            {caption}
          </div>
        ) : null}
      </div>

      {/* Khay phấn */}
      <div className="absolute -bottom-1 left-1/2 flex h-[18px] w-[46%] min-w-[160px] -translate-x-1/2 items-center justify-center gap-2 rounded-b-[7px] bg-gradient-to-b from-[#6b4a2c] to-[#4c331c] shadow-[0_8px_14px_-6px_rgba(0,0,0,0.6)]">
        <span className="h-[6px] w-10 rotate-[-3deg] rounded-full bg-[#f6f0df] shadow-sm" aria-hidden />
        <span className="h-[6px] w-7 rotate-[2deg] rounded-full bg-[#f6c66d]" aria-hidden />
        <span className="h-[11px] w-12 rounded-[3px] bg-gradient-to-b from-[#d9c7a6] to-[#8f7a5c] shadow-sm" aria-hidden />
      </div>
    </div>
  );
}
