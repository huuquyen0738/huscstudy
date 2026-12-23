"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface Token {
  text: string;
  start: number;
  end: number;
}

/** Chia câu thành các từ kèm khoảng tiến độ [start, end] trong câu (0..1). */
function tokenizeWithProgress(text: string): { tokens: Token[]; total: number } {
  const parts = text.split(/(\s+)/);
  let total = 0;
  for (const part of parts) {
    if (!/\s/.test(part)) total += part.length;
  }
  total = Math.max(1, total);
  let cursor = 0;
  const tokens: Token[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (/\s/.test(part)) {
      tokens.push({ text: part, start: cursor / total, end: cursor / total });
      continue;
    }
    const start = cursor / total;
    cursor += part.length;
    tokens.push({ text: part, start, end: cursor / total });
  }
  return { tokens, total };
}

/**
 * Phụ đề kiểu karaoke: từ đang đọc được tô nổi bật, các từ đã đọc chuyển màu nhấn.
 * `progress` nằm trong [0, 1]; khi câu chưa phát thì truyền 0.
 */
export function SubtitleText({
  text,
  progress,
  active = true,
  className,
  tone = "dark",
}: {
  text: string;
  progress: number;
  active?: boolean;
  className?: string;
  tone?: "dark" | "light";
}) {
  const { tokens } = useMemo(() => tokenizeWithProgress(text), [text]);
  const p = Math.max(0, Math.min(1, progress));

  return (
    <span className={cn("break-words", className)}>
      {tokens.map((tok, i) => {
        if (tok.end === tok.start) return <span key={i}>{tok.text}</span>;
        const isSpoken = p > 0 && tok.end <= p + 0.0001;
        const isCurrent = active && p > 0 && p >= tok.start && p < tok.end && p < 0.995;
        return (
          <span
            key={i}
            className={cn(
              "transition-colors duration-150",
              isCurrent
                ? "rounded-[5px] bg-chalk-accent px-[3px] py-[1px] font-semibold text-[#2b1b04] shadow-[0_0_0_1px_rgba(246,198,109,0.35)]"
                : isSpoken
                  ? tone === "dark"
                    ? "text-chalk-accent"
                    : "text-accent-hover"
                  : undefined,
            )}
          >
            {tok.text}
          </span>
        );
      })}
    </span>
  );
}
