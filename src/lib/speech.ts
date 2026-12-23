import type { Level, Sentence } from "./types";

/** Ước lượng thời lượng đọc của một câu (giây), dùng chung cho server & client. */
export function estimateDuration(text: string): number {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return 1;
  const words = clean.split(" ").length;
  const chars = clean.length;
  // Giọng đọc tiếng Việt tự nhiên: ~2.8 từ/giây, cộng khoảng nghỉ ngắn.
  const byWords = words / 2.8;
  const byChars = chars / 15.5;
  const base = Math.max(byWords, byChars);
  const punctuationPause =
    (clean.match(/[.!?…]/g)?.length ?? 0) * 0.28 +
    (clean.match(/[,;:]/g)?.length ?? 0) * 0.1;
  return Math.max(1.5, base + 0.65 + punctuationPause);
}

export function estimateSentencesDuration(sentences: Pick<Sentence, "text">[]): number {
  return sentences.reduce((sum, s) => sum + estimateDuration(s.text), 0);
}

export function estimateMinutesForSentences(sentences: Pick<Sentence, "text">[]): number {
  return Math.max(1, Math.round(estimateSentencesDuration(sentences) / 60));
}

export function filterSentencesByLevel(sentences: Sentence[], level: Level): Sentence[] {
  const maxDifficulty = level === "easy" ? 1 : level === "normal" ? 2 : 3;
  return sentences.filter((s) => s.difficulty <= maxDifficulty);
}

export const LEVEL_LABELS: Record<Level, { label: string; hint: string }> = {
  easy: {
    label: "Dễ hơn",
    hint: "Câu ngắn gọn, chỉ giữ những ý cốt lõi nhất.",
  },
  normal: {
    label: "Bình thường",
    hint: "Cân bằng giữa ý chính, ví dụ và giải thích.",
  },
  deep: {
    label: "Sâu hơn",
    hint: "Thêm chi tiết, liên hệ và câu hỏi đào sâu.",
  },
};

export const PHASE_LABELS: Record<Sentence["phase"], string> = {
  hook: "Mở đầu",
  intro: "Giới thiệu",
  explain: "Giải thích",
  example: "Ví dụ",
  question: "Dừng lại suy nghĩ",
  summary: "Tóm tắt",
  bridge: "Chuyển bài",
};
