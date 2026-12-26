import type { TeacherChoice } from "./teacher-address";
import { cleanInlineText, foldVietnamese, isStopword, splitSentences, tokenize } from "./text";
import type { AskResponse, Language } from "./types";

interface QaUnit {
  page: number;
  text: string;
  folded: string;
}

interface ScoredUnit {
  unit: QaUnit;
  score: number;
  matched: Set<string>;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWord(spacePadded: string, foldedToken: string): boolean {
  if (!foldedToken) return false;
  return spacePadded.includes(` ${foldedToken} `);
}

function tokenWeight(token: string): number {
  if (/^\d+$/.test(token)) return 1.5;
  if (/^[a-z]{2,6}$/.test(token) && token.length <= 4) return 1.5; // từ viết tắt: adn, atp, arn…
  if (token.length >= 6) return 1.6;
  if (token.length >= 4) return 1.25;
  return 0.8;
}

/**
 * Trả lời câu hỏi của người học dựa trên nội dung tài liệu (tìm câu liên quan nhất
 * theo độ trùng khớp từ khóa, luôn kèm số trang). Không bịa ngoài tài liệu.
 */
export function answerFromPages(
  question: string,
  pages: { page: number; text: string }[],
  lang: Language = "vi",
  teacher: TeacherChoice = "thay",
): AskResponse {
  const role = teacher === "co" ? "Cô" : "Thầy";
  const roleLower = teacher === "co" ? "cô" : "thầy";
  const cleanQuestion = cleanInlineText(question).slice(0, 400);
  const qRaw = tokenize(cleanQuestion).filter((w) => w.length >= 2 && !isStopword(w, lang));
  const qTokens = [...new Set(qRaw.map((w) => foldVietnamese(w)))];
  const qSurfaces = new Map<string, string>();
  for (const w of qRaw) {
    const f = foldVietnamese(w);
    if (!qSurfaces.has(f)) qSurfaces.set(f, w);
  }

  const noAnswer = (): AskResponse =>
    lang === "en"
      ? {
          answer:
            "I could not find this information in the uploaded document. Try rephrasing your question with keywords that appear in the lesson, or check the lesson content again.",
          pages: [],
          grounded: false,
          source: "local",
          refused: true,
        }
      : {
          answer: `${role} chưa tìm thấy thông tin này trong tài liệu đã tải lên. Em thử diễn đạt lại câu hỏi bằng những từ khóa xuất hiện trong bài, hoặc mở phần Nội dung để xem lại nhé.`,
          pages: [],
          grounded: false,
          source: "local",
          refused: true,
        };

  if (qTokens.length === 0) {
    return lang === "en"
      ? {
          answer: "Ask me a specific question about this document, for example: “What is …?”",
          pages: [],
          grounded: false,
          source: "local",
        }
      : {
          answer: `Em hãy hỏi ${roleLower} một câu cụ thể về nội dung tài liệu nhé, ví dụ: “Tế bào nhân sơ là gì?” hoặc “Vì sao tế bào nhân sơ trao đổi chất nhanh?”.`,
          pages: [],
          grounded: false,
          source: "local",
        };
  }

  // Gom câu từ tất cả các trang.
  const units: QaUnit[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    for (const raw of splitSentences(page.text)) {
      const text = cleanInlineText(raw);
      if (text.length < 22 || text.length > 700) continue;
      const folded = foldVietnamese(text);
      const key = folded.replace(/[^a-z0-9]/g, "");
      if (!key || seen.has(key)) continue;
      seen.add(key);
      units.push({ page: Math.max(1, page.page), text, folded: ` ${folded.replace(/[^a-z0-9]+/g, " ").trim()} ` });
    }
  }
  if (units.length === 0) return noAnswer();

  // Cụm 2 từ liền nhau trong câu hỏi (ví dụ: "tế bào", "nhân sơ") được cộng điểm.
  const qPairs: [string, string][] = [];
  for (let i = 0; i < qRaw.length - 1; i++) {
    const a = foldVietnamese(qRaw[i]);
    const b = foldVietnamese(qRaw[i + 1]);
    if (a !== b) qPairs.push([a, b]);
  }

  const scored: ScoredUnit[] = units.map((unit) => {
    const matched = new Set<string>();
    let score = 0;
    for (const tok of qTokens) {
      if (hasWord(unit.folded, tok)) {
        matched.add(tok);
        score += tokenWeight(tok);
      }
    }
    for (const [a, b] of qPairs) {
      if (unit.folded.includes(` ${a} ${b} `)) score += 1.8;
    }
    // Tín hiệu định nghĩa thường xuất hiện trong câu trả lời tốt.
    if (score > 0 && /\b(là|gọi là|được hiểu là|gồm|bao gồm|chia thành)\b/.test(unit.text.toLowerCase())) {
      score += 0.4;
    }
    return { unit, score, matched };
  });

  scored.sort((a, b) => b.score - a.score || a.unit.text.length - b.unit.text.length);
  const top = scored[0];
  if (!top || top.score < 1.1) return noAnswer();

  // Chọn thêm tối đa 2 câu liên quan để câu trả lời đủ ý.
  const chosen: ScoredUnit[] = [top];
  let combinedLength = top.unit.text.length;
  const covered = new Set(top.matched);
  for (const cand of scored.slice(1)) {
    if (chosen.length >= 3) break;
    if (cand.score < Math.max(1.4, top.score * 0.42)) break;
    if (combinedLength + cand.unit.text.length > 520) continue;
    // Ưu tiên câu bổ sung thêm từ khóa còn thiếu, hoặc câu có điểm rất cao.
    const addsNew = [...cand.matched].some((m) => !covered.has(m));
    if (!addsNew && cand.score < top.score * 0.72) continue;
    chosen.push(cand);
    combinedLength += cand.unit.text.length;
    for (const m of cand.matched) covered.add(m);
  }
  chosen.sort((a, b) => a.unit.page - b.unit.page || b.score - a.score);

  const coverage = covered.size / qTokens.length;
  const pagesCited = [...new Set(chosen.map((c) => c.unit.page))].sort((a, b) => a - b);
  const joined = chosen.map((c) => c.unit.text).join(" ");
  const pageText = pagesCited.length === 1 ? `${pagesCited[0]}` : pagesCited.join(", ");

  let answer: string;
  if (lang === "en") {
    const lead =
      coverage >= 0.5
        ? `According to the document (page ${pageText}): `
        : `I found some related information in the document (page ${pageText}), though it may not fully answer your question: `;
    answer = `${lead}${joined}`;
    if (coverage < 0.5) answer += " Try asking more specifically for a closer match.";
  } else {
    const lead =
      coverage >= 0.5
        ? `Theo tài liệu (trang ${pageText}): `
        : `${role} tìm thấy một phần thông tin liên quan trong tài liệu (trang ${pageText}), có thể chưa trả lời trọn câu hỏi của em: `;
    answer = `${lead}${joined}`;
    if (coverage < 0.5) {
      const missing = qTokens
        .filter((t) => !covered.has(t))
        .slice(0, 3)
        .map((t) => qSurfaces.get(t) ?? t);
      if (missing.length) {
        answer += ` Em thử hỏi cụ thể hơn về: ${missing.join(", ")} nhé.`;
      }
    }
  }

  // Câu trả lời chỉ được coi là "bám tài liệu" khi câu trích dẫn thực sự nằm trong tài liệu.
  const answerFolded = ` ${foldVietnamese(joined).replace(/[^a-z0-9]+/g, " ").trim()} `;
  const grounded = answerFolded.length > 10 && top.score >= 1.5 && coverage >= 0.34;
  return { answer, pages: pagesCited, grounded, source: "local" };
}

/** Tiện ích: ghép các trang của tài liệu từ chunk để hỏi đáp. */
export function pagesFromChunks(chunks: { page: number; text: string }[]): { page: number; text: string }[] {
  const map = new Map<number, string[]>();
  for (const c of chunks) {
    if (!map.has(c.page)) map.set(c.page, []);
    map.get(c.page)!.push(c.text);
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([page, texts]) => ({ page, text: texts.join("\n") }));
}

export interface AiQaContext {
  /** Các đoạn văn liên quan nhất, mỗi đoạn mở đầu bằng `[Trang N]`. */
  context: string;
  /** Những trang thực sự có mặt trong ngữ cảnh. */
  pages: number[];
  /** Có câu trùng khớp từ khoá đủ mạnh với câu hỏi hay không. */
  hasRelevant: boolean;
}

/**
 * Gom ngữ cảnh nhỏ, bám sát câu hỏi để gửi cho AI: chấm điểm từng câu trong tài liệu
 * giống bộ trả lời cục bộ, lấy các câu điểm cao kèm câu liền trước/liền sau để không mất ý.
 * Câu hỏi tổng quát (không khớp từ khoá nào) sẽ nhận phần mở đầu tài liệu làm ngữ cảnh.
 */
export function retrieveForAi(
  question: string,
  pages: { page: number; text: string }[],
  lang: Language = "vi",
  maxChars = 6500,
): AiQaContext {
  const cleanQuestion = cleanInlineText(question).slice(0, 400);
  const qRaw = tokenize(cleanQuestion).filter((w) => w.length >= 2 && !isStopword(w, lang));
  const qTokens = [...new Set(qRaw.map((w) => foldVietnamese(w)))];
  const qPairs: [string, string][] = [];
  for (let i = 0; i < qRaw.length - 1; i++) {
    const a = foldVietnamese(qRaw[i]);
    const b = foldVietnamese(qRaw[i + 1]);
    if (a !== b) qPairs.push([a, b]);
  }

  interface Unit {
    page: number;
    idx: number;
    text: string;
    score: number;
  }

  const pageBlocks: { page: number; sentences: string[] }[] = [];
  const units: Unit[] = [];
  const seen = new Set<string>();

  for (const p of pages) {
    const pageNo = Math.max(1, p.page);
    const sentences = splitSentences(p.text)
      .map((s) => cleanInlineText(s))
      .filter((s) => s.length >= 22 && s.length <= 700)
      .slice(0, 500);
    pageBlocks.push({ page: pageNo, sentences });
    sentences.forEach((text, idx) => {
      const folded = ` ${foldVietnamese(text).replace(/[^a-z0-9]+/g, " ").trim()} `;
      const key = folded.replace(/\s+/g, "");
      if (!key || seen.has(key)) return;
      seen.add(key);
      let score = 0;
      for (const tok of qTokens) {
        if (folded.includes(` ${tok} `)) score += tokenWeight(tok);
      }
      for (const [a, b] of qPairs) {
        if (folded.includes(` ${a} ${b} `)) score += 1.8;
      }
      if (score > 0 && /\b(là|gọi là|được hiểu là|gồm|bao gồm|chia thành)\b/.test(text.toLowerCase())) {
        score += 0.4;
      }
      units.push({ page: pageNo, idx, text, score });
    });
  }

  units.sort((a, b) => b.score - a.score || a.text.length - b.text.length);
  const topScore = units[0]?.score ?? 0;
  const blocksByPage = new Map(pageBlocks.map((b) => [b.page, b.sentences]));
  const chosenKeys = new Set<string>();
  const chosen: { page: number; idx: number; text: string }[] = [];

  const addSentence = (page: number, idx: number) => {
    const text = blocksByPage.get(page)?.[idx];
    if (!text) return;
    const key = `${page}:${idx}`;
    if (chosenKeys.has(key)) return;
    chosenKeys.add(key);
    chosen.push({ page, idx, text });
  };

  if (qTokens.length > 0 && topScore > 0) {
    const minScore = Math.max(0.8, topScore * 0.25);
    let picked = 0;
    for (const u of units) {
      if (picked >= 5 || u.score < minScore) break;
      addSentence(u.page, u.idx - 1);
      addSentence(u.page, u.idx);
      addSentence(u.page, u.idx + 1);
      picked += 1;
    }
  }

  if (chosen.length === 0) {
    // Câu hỏi tổng quát hoặc không khớp từ khoá: lấy phần mở đầu để AI vẫn có ngữ cảnh.
    for (const block of pageBlocks.slice(0, 2)) {
      for (let i = 0; i < Math.min(3, block.sentences.length); i++) addSentence(block.page, i);
    }
  }

  chosen.sort((a, b) => a.page - b.page || a.idx - b.idx);
  const lines: string[] = [];
  const contextPages = new Set<number>();
  let used = 0;
  for (const c of chosen) {
    const line = `[Trang ${c.page}] ${c.text}`;
    if (used + line.length + 1 > maxChars) {
      if (used === 0) {
        lines.push(line.slice(0, maxChars));
        contextPages.add(c.page);
      }
      break;
    }
    lines.push(line);
    contextPages.add(c.page);
    used += line.length + 1;
  }

  return {
    context: lines.join("\n"),
    pages: [...contextPages].sort((a, b) => a - b),
    hasRelevant: topScore >= 1.1,
  };
}

export { escapeRegex };
