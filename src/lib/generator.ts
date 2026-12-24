import type { ExtractedPage } from "./extract";
import { readEnv } from "./runtime";
import type {
  BoardNote,
  Language,
  Lesson,
  Phase,
  Question,
  Sentence,
} from "./types";
import { estimateMinutesForSentences } from "./speech";
import {
  capitalizeFirst,
  cleanInlineText,
  extractKeywords,
  foldVietnamese,
  hasVietnameseDiacritics,
  isStopword,
  keyPointOf,
  shortenForSpeech,
  splitSentences,
  stripHeadingMarker,
  tokenize,
  truncate,
  wordCount,
  type Keyword,
} from "./text";

/* ══════════════════════════ 1. Phân tích tài liệu ══════════════════════════ */

interface Block {
  kind: "heading" | "paragraph" | "bullet" | "formula";
  text: string;
  page: number;
  headingLevel?: number;
}

interface Section {
  title: string;
  blocks: Block[];
  words: number;
  /** Tên phần lớn chứa mục này (ví dụ "PHẦN A. ĐỌC HIỂU") nếu tài liệu chia phần. */
  part?: string;
}

interface LessonChunk {
  title: string;
  blocks: Block[];
  words: number;
  autoTitle: boolean;
}

const PAGE_NOISE = [/^trang\s+\d+(\s*\/\s*\d+)?$/i, /^page\s+\d+(\s*of\s*\d+)?$/i, /^\d{1,3}$/];
/** Dòng điền biểu mẫu kiểu "Họ và tên: ........" — bỏ hẳn để không dính vào tiêu đề / đoạn văn. */
const FORM_LEADER_RE = /^[^.!?]{0,70}[:：]\s*[.…_·\-]{3,}\s*$/u;

function isNoiseLine(line: string): boolean {
  const t = line.trim();
  return PAGE_NOISE.some((re) => re.test(t)) || FORM_LEADER_RE.test(t);
}

export function looksLikeFormula(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 110 || wordCount(t) > 20) return false;
  if (/\\frac|\\sqrt|\\times|\\Delta/.test(t)) return true;
  if (!/[=≈≤≥]/.test(t)) return false;
  // Có ít nhất một ký hiệu toán / biến số kiểu công thức.
  return /[A-Za-zÀ-ỹ]\s*[=≈≤≥]|[=≈≤≥]\s*[A-Za-zÀ-ỹ0-9]/.test(t) && /[A-Za-z0-9]/.test(t);
}

export function formulaToSpeech(formula: string, lang: Language = "vi"): string {
  let s = formula.trim();
  // LaTeX đơn giản
  s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "$1 / $2");
  s = s.replace(/\\sqrt\s*\{([^{}]+)\}/g, "√$1");
  s = s.replace(/\\times/g, "×").replace(/\\cdot/g, "×").replace(/\\div/g, "÷");
  s = s.replace(/\\Delta/g, "Δ").replace(/\\pi/g, "π").replace(/\\alpha/g, "α");
  s = s.replace(/\\beta/g, "β").replace(/\\lambda/g, "λ").replace(/\\omega/g, "ω");
  s = s.replace(/\\left|\\right|\\,|\\;|\\!/g, " ").replace(/[{}]/g, " ");
  s = s.replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/\^(\w)/g, "^$1");
  s = s.replace(/\s+/g, " ").trim();

  const vi: [RegExp, string][] = [
    [/≈/g, " xấp xỉ "],
    [/≤/g, " nhỏ hơn hoặc bằng "],
    [/≥/g, " lớn hơn hoặc bằng "],
    [/≠/g, " khác "],
    [/=/g, " bằng "],
    [/\+/g, " cộng "],
    [/×|\*/g, " nhân "],
    [/÷|\//g, " chia "],
    [/−/g, " trừ "],
    [/-(?=\s*\d|\s*[A-Za-zÀ-ỹ])/g, " trừ "],
    [/²/g, " bình phương "],
    [/³/g, " lập phương "],
    [/\^([A-Za-z0-9]+)/g, " mũ $1 "],
    [/√/g, " căn bậc hai của "],
    [/π/g, " pi "],
    [/Δ/g, " đen-ta "],
    [/α/g, " an-pha "],
    [/β/g, " bê-ta "],
    [/λ/g, " lam-đa "],
    [/ω/g, " ô-mê-ga "],
    [/°/g, " độ "],
    [/℃/g, " độ C "],
    [/∑/g, " tổng của "],
    [/%/g, " phần trăm "],
    [/[·⋅]/g, " nhân "],
    [/:/g, " chia "],
  ];
  const en: [RegExp, string][] = [
    [/≈/g, " approximately "],
    [/≤/g, " less than or equal to "],
    [/≥/g, " greater than or equal to "],
    [/≠/g, " not equal to "],
    [/=/g, " equals "],
    [/\+/g, " plus "],
    [/×|\*/g, " times "],
    [/÷|\//g, " divided by "],
    [/−|-/g, " minus "],
    [/²/g, " squared "],
    [/³/g, " cubed "],
    [/\^([A-Za-z0-9]+)/g, " to the power of $1 "],
    [/√/g, " square root of "],
    [/π/g, " pi "],
    [/Δ/g, " delta "],
    [/α/g, " alpha "],
    [/β/g, " beta "],
    [/λ/g, " lambda "],
    [/%/g, " percent "],
    [/[·⋅]/g, " times "],
  ];
  for (const [re, rep] of lang === "vi" ? vi : en) s = s.replace(re, rep);
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/(\s+(bằng|cộng|trừ|nhân|chia|mũ|equals|plus|minus|times|divided by|to the power of)\s+)+/g, (m) =>
    m.replace(/\s+/g, " "),
  );
  return capitalizeFirst(s);
}

/**
 * Biến văn bản từng trang thành các khối logic (tiêu đề, đoạn, gạch đầu dòng,
 * công thức). Dòng bị ngắt do xuống hàng trong PDF được nối lại thành đoạn.
 */
export function parseBlocks(pages: ExtractedPage[]): Block[] {
  const blocks: Block[] = [];
  // Phát hiện dòng đầu/cuối trang lặp lại (header/footer) để bỏ qua.
  const edgeCounts = new Map<string, number>();
  for (const p of pages) {
    const lines = p.text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 3) continue;
    for (const edge of [lines[0], lines[lines.length - 1]]) {
      const key = foldVietnamese(edge).replace(/\d+/g, "#");
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
    }
  }
  const repeatThreshold = Math.max(3, Math.ceil(pages.length * 0.6));

  for (const p of pages) {
    const rawLines = p.text
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .filter((l) => !isNoiseLine(l));
    // Bỏ header/footer lặp lại ở đầu/cuối trang.
    while (rawLines.length > 2) {
      const firstKey = foldVietnamese(rawLines[0]).replace(/\d+/g, "#");
      const lastKey = foldVietnamese(rawLines[rawLines.length - 1]).replace(/\d+/g, "#");
      if ((edgeCounts.get(firstKey) ?? 0) >= repeatThreshold && rawLines[0].length < 70) rawLines.shift();
      else if ((edgeCounts.get(lastKey) ?? 0) >= repeatThreshold && rawLines[rawLines.length - 1].length < 70) rawLines.pop();
      else break;
    }

    let buffer = "";
    let bufferKind: Block["kind"] = "paragraph";
    const flush = () => {
      const text = cleanInlineText(buffer);
      if (text) blocks.push({ kind: bufferKind, text, page: p.page });
      buffer = "";
      bufferKind = "paragraph";
    };
    const pushLongText = (text: string) => {
      // Câu quá dài / cả đoạn dài: cắt thành khối nhỏ theo câu.
      const sentences = splitSentences(text);
      let acc = "";
      for (const sent of sentences) {
        if ((acc + " " + sent).trim().length > 520 && acc) {
          blocks.push({ kind: "paragraph", text: cleanInlineText(acc), page: p.page });
          acc = "";
        }
        acc = (acc + " " + sent).trim();
      }
      if (acc) blocks.push({ kind: "paragraph", text: cleanInlineText(acc), page: p.page });
    };

    for (const line of rawLines) {
      const markdownHeading = /^(#{1,6})\s+/.test(line);
      const strongHeading =
        markdownHeading ||
        /^(chương|bài|phần|mục|unit|chapter|lesson|section)\s+[\dIVXLC]+/iu.test(line) ||
        /^[IVXLC]{1,5}[.)]\s+\p{Lu}/u.test(line) ||
        /^(?:\d{1,2}(?:\.\d{1,2}){0,2})[.)]?\s+\p{Lu}/u.test(line) && !/[.!?…]$/.test(line) && line.length <= 90;

      if (strongHeading) {
        flush();
        const level = markdownHeading ? line.match(/^#+/)?.[0].length ?? 2 : 1;
        blocks.push({
          kind: "heading",
          text: stripHeadingMarker(line),
          page: p.page,
          headingLevel: level,
        });
        continue;
      }

      if (looksLikeFormula(line) && !/[.!?…]$/.test(line)) {
        flush();
        blocks.push({ kind: "formula", text: line, page: p.page });
        continue;
      }

      const bulletMatch = /^([-–—•●▪◦*]+)\s+/.test(line);
      if (bulletMatch) {
        flush();
        bufferKind = "bullet";
        buffer = line.replace(/^([-–—•●▪◦*]+)\s+/, "");
        // Dòng bullet ngắn thường trọn ý; dòng dài sẽ được nối tiếp.
        if (buffer.length > 40) flush();
        continue;
      }

      if (!buffer) {
        buffer = line;
        bufferKind = "paragraph";
      } else {
        // Nối dòng bị ngắt trong PDF.
        buffer += " " + line;
      }

      const endsSentence = /[.!?…]["”’)\]]?$/.test(buffer);
      if (endsSentence || buffer.length > 650) {
        if (buffer.length > 520) pushLongText(buffer);
        else flush();
      }
    }
    flush();
  }
  return blocks;
}

function blocksToText(blocks: Block[]): string {
  return blocks.map((b) => b.text).join("\n");
}

function sectionTitleFromCourse(title: string, raw: string): string {
  const clean = stripHeadingMarker(raw).replace(/\s+/g, " ").trim();
  return clean;
}

/** Chọn cấp tiêu đề dùng làm ranh giới bài: cấp thô nhất đủ chia tài liệu thành số mục mong muốn. */
function choosePrimaryHeadingLevel(blocks: Block[], desiredFromWords: number): number {
  const levels = blocks
    .filter((b) => b.kind === "heading")
    .map((b) => Math.max(1, Math.min(6, b.headingLevel ?? 1)));
  if (levels.length === 0) return 1;
  const unique = [...new Set(levels)].sort((a, b) => a - b);
  const needed = Math.max(1, desiredFromWords);
  for (const level of unique) {
    const count = levels.filter((lv) => lv <= level).length;
    if (count >= needed) return level;
  }
  return unique[unique.length - 1];
}

/**
 * Gom khối theo tiêu đề. Tiêu đề cấp lớn hơn (thô hơn) primaryLevel (ví dụ "PHẦN A")
 * được ghi nhớ làm ngữ cảnh "part" thay vì tạo bài riêng; tiêu đề cấp nhỏ hơn
 * (mục con) được giữ nội dung đi liền mạch trong bài hiện tại.
 */
function buildSections(blocks: Block[], docTitle: string, primaryLevel: number): Section[] {
  const sections: Section[] = [];
  let currentPart = "";
  let current: Section = { title: "", blocks: [], words: 0, part: "" };
  const pushSection = () => {
    if (current.blocks.length > 0) {
      sections.push(current);
    }
  };
  const startSection = (title: string) => {
    current = { title, blocks: [], words: 0, part: currentPart };
  };
  for (const b of blocks) {
    if (b.kind === "heading") {
      const level = Math.max(1, Math.min(6, b.headingLevel ?? 1));
      const headingText = sectionTitleFromCourse(docTitle, b.text);
      if (!headingText) continue;
      const isDocTitleDuplicate =
        foldVietnamese(headingText) === foldVietnamese(docTitle) && current.blocks.length === 0 && sections.length === 0;
      if (isDocTitleDuplicate) {
        if (level < primaryLevel) currentPart = headingText;
        continue;
      }
      if (level < primaryLevel) {
        if (current.blocks.length > 0) {
          pushSection();
          currentPart = headingText;
          startSection("");
        } else {
          currentPart = headingText;
          current.part = headingText;
          current.title = "";
        }
        continue;
      }
      if (level === primaryLevel) {
        if (current.blocks.length > 0) {
          pushSection();
          startSection(headingText);
        } else {
          current.title = headingText;
          current.part = currentPart;
        }
        continue;
      }
      // Tiêu đề mục con: không cắt bài ở đây, nội dung vẫn thuộc mục lớn hiện tại.
      continue;
    }
    current.blocks.push(b);
    current.words += wordCount(b.text);
  }
  pushSection();
  // Bỏ các mục không có nội dung.
  return sections.filter((s) => s.blocks.length > 0);
}

function deriveAutoTitle(text: string, index: number, total: number, docTitle: string, lang: Language): string {
  const cleanDocTitle = docTitle.replace(/\s+/g, " ").trim();
  // Bài duy nhất: dùng luôn tên tài liệu (thường mô tả đúng chủ đề hơn cụm từ khóa rời rạc).
  if (total <= 1 && cleanDocTitle.length >= 4 && cleanDocTitle.length <= 90) {
    return cleanDocTitle;
  }
  const kws = extractKeywords(text, { limit: 6, lang });
  // Ưu tiên cụm từ thường (không phải viết tắt in hoa) khi đặt tên bài.
  const preferred = kws.filter((k) => !/^[A-ZĐ0-9\s.,\-–/]+$/.test(k.term));
  const pick = preferred.length >= 2 ? preferred.slice(0, 2) : kws;
  if (pick.length >= 2) {
    const topic = `${capitalizeFirst(pick[0].term)} và ${pick[1].term}`;
    return total > 1 ? `${index + 1}. ${capitalizeFirst(topic)}` : capitalizeFirst(topic);
  }
  if (pick.length === 1) {
    return lang === "en" ? `Understanding ${pick[0].term}` : `Tìm hiểu về ${pick[0].term}`;
  }
  if (cleanDocTitle.length >= 4) return cleanDocTitle;
  const first = splitSentences(text)[0] ?? docTitle;
  return truncate(keyPointOf(first, 48), 52);
}

/** Rút gọn tiêu đề theo ranh giới từ, không thêm dấu "…" thừa. */
function clipTitle(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const slice = t.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,;:.\-–—\s]+$/, "").trim();
}

/** Đưa tiêu đề viết hoa toàn bộ về dạng câu bình thường, trừ khi có từ viết tắt (AMR, WHO, PDF…). */
function sentenceCaseAllCaps(text: string): string {
  const t = text.trim();
  if (!t) return t;
  const letters = t.replace(/[^\p{L}]/gu, "");
  if (letters.length < 6 || /\p{Ll}/u.test(t)) return t;
  const tokens = t
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""))
    .filter(Boolean);
  const hasAcronym = tokens.some((w) => w.length <= 4 && !hasVietnameseDiacritics(w));
  if (hasAcronym) return t;
  return capitalizeFirst(t.toLocaleLowerCase("vi"));
}

function stripPartSuffix(title: string): string {
  return title.replace(/\s*\(Phần\s+\d+\)$/iu, "").trim();
}

function cleanLessonTitle(title: string, index: number, docTitle: string): string {
  const raw = title.trim().replace(/\s+/g, " ");
  const partSuffix = /\(Phần\s+\d+\)$/iu.exec(raw)?.[0] ?? "";
  let base = stripPartSuffix(raw);
  // Chuẩn hóa tiền tố "Chương 1: …", "Phần A: …", "Bài 2: …".
  const prefixRe = /^(chương|bài|phần|mục|unit|chapter|lesson|section)\s+(\d+|[IVXLC]+|[A-Z])\s*[:.\-–—]\s*(.*)$/iu;
  const m = prefixRe.exec(base);
  if (m) {
    const word = capitalizeFirst(m[1].toLocaleLowerCase("vi"));
    const num = m[2].toLocaleUpperCase("vi");
    const rest = sentenceCaseAllCaps(m[3] ?? "").replace(/[:.\-–—\s]+$/, "");
    base = rest ? `${word} ${num}: ${rest}` : `${word} ${num}`;
  } else {
    base = sentenceCaseAllCaps(base).replace(/[:.\-–—\s]+$/, "");
  }
  const maxBase = 90 - (partSuffix ? partSuffix.length + 1 : 0);
  base = clipTitle(base, maxBase);
  if (!base) base = clipTitle(`${docTitle} — Phần ${index + 1}`, 90);
  return partSuffix && !/\(Phần\s+\d+\)$/iu.test(base) ? `${base} ${partSuffix}` : base;
}

function finalizeChunks(
  sections: Section[],
  target: number,
  desiredCount: number,
  docTitle: string,
  lang: Language,
  autoTitle: boolean,
): LessonChunk[] {
  const rawChunks: { title: string; blocks: Block[]; words: number; autoTitle: boolean }[] = [];
  if (sections.length === 0) return [];

  // Nếu chỉ cần 1 bài: gộp toàn bộ. Một mục duy nhất có tiêu đề thì lấy tiêu đề mục;
  // nhiều mục gộp lại thì lấy tên tài liệu (rộng hơn, không bị phiến diện theo mục đầu).
  if (desiredCount <= 1) {
    const blocks = sections.flatMap((s) => s.blocks);
    const words = blocks.reduce((sum, b) => sum + wordCount(b.text), 0);
    const firstHeading = sections.map((s) => s.title.trim()).find(Boolean) ?? "";
    const cleanDocTitle = docTitle.replace(/\s+/g, " ").trim();
    let title = "";
    if (sections.length === 1 && firstHeading) title = firstHeading;
    else if (cleanDocTitle.length >= 4 && cleanDocTitle.length <= 90) title = cleanDocTitle;
    else title = firstHeading;
    return [{ title: title ? cleanLessonTitle(title, 0, docTitle) : "", blocks, words, autoTitle: !title || autoTitle }];
  }

  const maxSectionWords = Math.max(target * 1.45, 420);
  // Tách section quá dài thành nhiều phần theo đoạn.
  const units: {
    title: string;
    blocks: Block[];
    words: number;
    split?: { part: number; total: number };
    originalTitle: string;
    part?: string;
  }[] = [];
  for (const s of sections) {
    const originalTitle = s.title;
    if (s.words > maxSectionWords && s.blocks.length > 1) {
      const parts = Math.max(2, Math.round(s.words / target));
      const partTarget = s.words / parts;
      let cur: Block[] = [];
      let curWords = 0;
      let partIdx = 0;
      const pushPart = () => {
        if (!cur.length) return;
        partIdx += 1;
        units.push({
          title: originalTitle ? `${originalTitle} (Phần ${partIdx})` : "",
          blocks: cur,
          words: curWords,
          originalTitle,
          part: s.part,
          split: { part: partIdx, total: parts },
        });
        cur = [];
        curWords = 0;
      };
      for (const b of s.blocks) {
        const w = wordCount(b.text);
        if (cur.length > 0 && curWords + w > partTarget * 1.2) pushPart();
        cur.push(b);
        curWords += w;
      }
      pushPart();
    } else {
      units.push({ title: s.title, blocks: s.blocks, words: s.words, originalTitle, part: s.part });
    }
  }

  // Nếu một unit đơn lẻ vẫn quá lớn (ít đoạn nhưng dài), cắt theo câu.
  const flatUnits: typeof units = [];
  for (const u of units) {
    if (u.words > maxSectionWords * 1.25) {
      const sentences: Block[] = [];
      for (const b of u.blocks) {
        const sents = b.kind === "formula" ? [b] : splitSentences(b.text).map((s) => ({ kind: b.kind, text: s, page: b.page }));
        sentences.push(...sents);
      }
      const parts = Math.max(2, Math.round(u.words / target));
      let cur: Block[] = [];
      let curWords = 0;
      let partIdx = 0;
      const pushPart = () => {
        if (!cur.length) return;
        partIdx += 1;
        const t = u.title ? `${u.title.replace(/\s*\(Phần \d+\)$/, "")} (Phần ${partIdx})` : "";
        flatUnits.push({ ...u, title: t, blocks: cur, words: curWords, split: { part: partIdx, total: parts } });
        cur = [];
        curWords = 0;
      };
      for (const s of sentences) {
        const w = wordCount(s.text);
        if (cur.length > 0 && curWords + w > (u.words / parts) * 1.25) pushPart();
        cur.push(s);
        curWords += w;
      }
      pushPart();
    } else {
      flatUnits.push(u);
    }
  }

  // Gom các unit thành bài theo mục tiêu số từ; ưu tiên ranh giới section.
  let i = 0;
  while (i < flatUnits.length) {
    const u = flatUnits[i];
    // Nếu unit đã là một phần của section bị tách, thường đứng riêng thành bài.
    if (u.split) {
      rawChunks.push({ title: u.title, blocks: u.blocks, words: u.words, autoTitle: !u.title || autoTitle });
      i += 1;
      continue;
    }
    const group = [u];
    let words = u.words;
    i += 1;
    while (i < flatUnits.length) {
      const next = flatUnits[i];
      if (next.split) break;
      // Đủ dài và đã qua ít nhất 80% mục tiêu -> dừng.
      if (words >= target * 0.8) break;
      // Không gộp nếu vượt quá 1.45 lần mục tiêu (trừ khi bài hiện tại quá ngắn).
      if (words + next.words > target * 1.45 && words > target * 0.45) break;
      group.push(next);
      words += next.words;
      i += 1;
    }
    const titles = group.map((g) => g.title).filter(Boolean);
    const parts = group.map((g) => (g.part ?? "").trim());
    const sharedPart = parts[0] && parts.every((p) => p === parts[0]) ? parts[0] : "";
    let title = "";
    if (titles.length === 1) {
      title = titles[0];
    } else if (titles.length > 1 && sharedPart) {
      // Nhiều mục cùng nằm trong một phần lớn (PHẦN A, PHẦN B…): lấy tên phần làm tiêu đề bài.
      title = sharedPart;
    } else if (titles.length > 1) {
      const first = titles[0].replace(/\s*\(Phần \d+\)$/, "");
      title = titles.length === 2 ? `${first} & ${titles[1]}` : `${first} & ${titles.length - 1} chủ đề khác`;
    } else if (sharedPart) {
      title = sharedPart;
    }
    if (title.length > 100) title = clipTitle(title, 100);
    rawChunks.push({ title, blocks: group.flatMap((g) => g.blocks), words, autoTitle: !title || autoTitle });
  }

  // Gộp bài cuối quá ngắn vào bài trước nếu không vượt quá giới hạn.
  if (rawChunks.length > 1) {
    const last = rawChunks[rawChunks.length - 1];
    const prev = rawChunks[rawChunks.length - 2];
    const prevIsSplitPart = /\(Phần \d+\)$/.test(prev.title);
    if (last.words < target * 0.33 && !prevIsSplitPart && prev.words + last.words <= target * 1.6) {
      rawChunks.pop();
      prev.blocks = [...prev.blocks, ...last.blocks];
      prev.words += last.words;
      if (prev.title && last.title) {
        // Giữ tiêu đề trước, không nối tiêu đề rườm rà.
      }
    }
  }

  // Giới hạn số bài tối đa bằng cách gộp các bài nhỏ nhất liền kề.
  const maxLessons = Number(readEnv("MAX_LESSONS_PER_DOC") || 12);
  while (rawChunks.length > maxLessons) {
    let bestIdx = 0;
    let bestSum = Infinity;
    for (let k = 0; k < rawChunks.length - 1; k++) {
      const sum = rawChunks[k].words + rawChunks[k + 1].words;
      if (sum < bestSum) {
        bestSum = sum;
        bestIdx = k;
      }
    }
    const a = rawChunks[bestIdx];
    const b = rawChunks[bestIdx + 1];
    rawChunks.splice(bestIdx, 2, {
      title: (a.title || b.title).replace(/\s*\(Phần\s+\d+\)$/iu, ""),
      blocks: [...a.blocks, ...b.blocks],
      words: a.words + b.words,
      autoTitle: a.autoTitle && b.autoTitle,
    });
  }

  return rawChunks.map((c, idx) => {
    const text = blocksToText(c.blocks);
    let title = c.title;
    let auto = c.autoTitle;
    if (!title || !title.trim()) {
      title = deriveAutoTitle(text, idx, rawChunks.length, docTitle, lang);
      auto = true;
    }
    return { title: cleanLessonTitle(title, idx, docTitle), blocks: c.blocks, words: c.words, autoTitle: auto };
  });
}

export function splitIntoSections(pages: ExtractedPage[], docTitle: string): LessonChunk[] {
  const blocks = parseBlocks(pages);
  if (blocks.length === 0) return [];
  const fullText = blocksToText(blocks);
  const totalWords = wordCount(fullText);
  const lang = /[ăâđêôơư]/i.test(fullText) ? "vi" : "vi";
  const maxLessons = Math.max(1, Number(readEnv("MAX_LESSONS_PER_DOC") || 12));
  const desiredFromWords = Math.max(1, Math.round(totalWords / 470));
  const primaryLevel = choosePrimaryHeadingLevel(blocks, desiredFromWords);
  const sections = buildSections(blocks, docTitle, primaryLevel);
  // Tôn trọng các tiêu đề mục thật (chương / câu hỏi / phần) nếu chúng đủ dày để thành bài riêng.
  const titledSections = sections.filter((s) => s.title.trim().length >= 4 && s.words >= 35).length;
  const desiredCount = Math.min(maxLessons, Math.max(desiredFromWords, titledSections, 1));
  const target = totalWords / desiredCount;
  const hasRealHeadings = sections.some((s) => s.title.length > 0);
  let chunks = finalizeChunks(sections, target, desiredCount, docTitle, lang, !hasRealHeadings);

  // Nếu tài liệu không có tiêu đề thật và chỉ ra 1 bài nhưng đủ dài, chia theo đoạn.
  if (chunks.length === 1 && desiredCount > 1) {
    const only = chunks[0];
    const blocks = only.blocks;
    if (blocks.length >= desiredCount) {
      const parts: LessonChunk[] = [];
      const partTarget = only.words / desiredCount;
      let cur: Block[] = [];
      let curWords = 0;
      const push = () => {
        if (!cur.length) return;
        parts.push({ title: "", blocks: cur, words: curWords, autoTitle: true });
        cur = [];
        curWords = 0;
      };
      for (const b of blocks) {
        const w = wordCount(b.text);
        if (cur.length > 0 && curWords + w > partTarget * 1.15) push();
        cur.push(b);
        curWords += w;
      }
      push();
      if (parts.length > 1) chunks = parts;
    }
  }

  // Đảm bảo tiêu đề tự động cho các bài chưa có tên / tiêu đề rác.
  const resolved: LessonChunk[] = chunks.map((c, idx) => {
    const raw = (c.title ?? "").trim();
    const needsAuto = !raw || raw.length < 4 || /^[\d\s.\-–—:]+$/.test(raw);
    const title = needsAuto
      ? deriveAutoTitle(blocksToText(c.blocks), idx, chunks.length, docTitle, lang)
      : raw;
    return {
      ...c,
      title: cleanLessonTitle(title, idx, docTitle),
      autoTitle: needsAuto || c.autoTitle,
    };
  });

  // Khử trùng tiêu đề: các bài trùng tên (kể cả sau khi rút gọn) được đánh số (Phần 1), (Phần 2)…
  const baseTitleOf = (t: string) => stripPartSuffix(t);
  const groupCount = new Map<string, number>();
  for (const c of resolved) {
    const key = foldVietnamese(baseTitleOf(c.title));
    groupCount.set(key, (groupCount.get(key) ?? 0) + 1);
  }
  const seenCount = new Map<string, number>();
  return resolved.map((c, idx) => {
    const base = baseTitleOf(c.title);
    const key = foldVietnamese(base);
    if ((groupCount.get(key) ?? 1) <= 1) return { ...c, title: cleanLessonTitle(base, idx, docTitle) };
    const n = (seenCount.get(key) ?? 0) + 1;
    seenCount.set(key, n);
    return { ...c, title: cleanLessonTitle(`${base} (Phần ${n})`, idx, docTitle) };
  });
}

/* ══════════════════════════ 2. Soạn lời giảng 5 bước ══════════════════════════ */

type SentenceQuality = "clean" | "weak" | "junk";

interface SrcSentence {
  text: string;
  page: number;
  score: number;
  index: number;
  quality?: SentenceQuality;
}

const FORM_LABEL_RE =
  /^\s*(?:họ (?:và )?tên|họ tên|lớp|môn học|giảng viên|giáo viên|sinh viên|msv|mssv|mã (?:số|sinh viên|đề)|stt|nhóm|tổ|điểm|ngày|hạn nộp)\s*[:：]/iu;

/**
 * Phân loại câu nguồn trước khi đưa vào bài giảng / câu hỏi:
 * - "clean": câu văn hoàn chỉnh, đủ ý, dùng làm ý chính được.
 * - "weak": mảnh bảng, dòng bullet cụt — chỉ dùng khi tài liệu thiếu câu hoàn chỉnh.
 * - "junk": tiêu đề in hoa, dòng chấm điền trong biểu mẫu, khối chữ bị nối từ bảng… — bỏ hẳn.
 */
function classifySourceSentence(text: string): SentenceQuality {
  const s = text.trim();
  const words = s.split(/\s+/).filter(Boolean);
  if (s.length < 24 || words.length < 4) return "junk";
  if (/\.{4,}|_{4,}|…{2,}/.test(s)) return "junk";
  if (FORM_LABEL_RE.test(s) && s.length < 110) return "junk";
  if (/^(?:https?:\/\/|www\.)\S+$/i.test(s)) return "junk";
  // Dòng tiêu đề viết hoa toàn bộ.
  const letters = s.replace(/[^\p{L}]/gu, "");
  const upper = s.replace(/[^\p{Lu}]/gu, "");
  if (letters.length >= 16 && upper.length / letters.length > 0.6) return "junk";
  // Nhiều từ viết hoa đứng giữa câu (không đứng sau dấu kết câu): dấu hiệu các ô bảng bị nối thành một khối.
  let midCaps = 0;
  for (let i = 1; i < words.length; i++) {
    if (/^[“"(\[]?\p{Lu}/u.test(words[i]) && !/[.!?…:;"”’)\]]$/.test(words[i - 1])) midCaps += 1;
  }
  if (midCaps >= 7) return "junk";
  if (words.length < 5 || s.length < 32) return "weak";
  if (s.includes(" | ")) return "weak";
  // Dòng giao bài tập kiểu mệnh lệnh ("Giải thích hai phép so sánh trong [4].") không phải nội dung giảng.
  // Giữ lại nhãn có dấu hai chấm kiểu "Giải thích: ..." vì phần sau thường là lời giải thích thật.
  if (/^(?:giải thích|dùng|chỉ|dẫn|với mục|tìm|viết|đọc|phân biệt|đề xuất|nêu|trình bày|tóm tắt|kiểm chứng|tra cứu|xác định|chọn|lập|điền|ghép|sửa|đặt câu|cho biết)\b(?!\s*[:：])/iu.test(s)) {
    return "weak";
  }
  if (!/[.!?…]["”’)\]]?$/.test(s)) return "weak";
  if (words.length > 64 || s.length > 460) return "weak";
  const punct = (s.match(/[,;:]/g) ?? []).length;
  if (words.length > 40 && punct < 2) return "weak";
  if (midCaps >= 4) return "weak";
  return "clean";
}

function scoreSourceSentence(text: string, index: number, total: number, kwScore: Map<string, number>): number {
  const words = wordCount(text);
  let score = 0;
  if (index === 0) score += 2.4;
  if (index === total - 1) score += 1.2;
  if (words >= 8 && words <= 32) score += 1.1;
  if (words > 48) score -= 1.3;
  const lower = text.toLowerCase();
  if (/(là|gọi là|được hiểu là|khái niệm|định nghĩa|bao gồm|gồm|chia thành|phân thành|cấu tạo|chức năng|vai trò)/.test(lower)) score += 1.5;
  if (/\d/.test(text)) score += 0.55;
  if (/(ví dụ|chẳng hạn|như là)/.test(lower)) score += 0.4;
  if (/(tuy nhiên|do đó|vì vậy|vì thế|kết quả là|nguyên nhân)/.test(lower)) score += 0.5;
  // Điểm theo từ khóa xuất hiện trong câu.
  const folded = foldVietnamese(text);
  let hits = 0;
  for (const [kw, weight] of kwScore) {
    if (folded.includes(kw)) {
      hits += weight;
      if (hits > 5) break;
    }
  }
  score += Math.min(2.6, hits * 0.45);
  return score;
}

function buildBoardForPoint(pointNumber: number, totalPoints: number, pointText: string, sentenceText: string, keyPoint: string): BoardNote {
  const kws = extractKeywords(sentenceText, { limit: 4 }).map((k) => k.term);
  return {
    kind: "point",
    title: `Ý ${pointNumber} / ${totalPoints}`,
    subtitle: truncate(pointText, 70),
    lines: [truncate(keyPoint, 118)],
    chips: kws.slice(0, 3),
    badge: "Từ tài liệu",
  };
}

function buildTemplates(lang: Language) {
  if (lang === "en") {
    return {
      hook1: (title: string) => `Hello! Before we begin, let's pause for a question: why does ${title.toLowerCase()} matter in the first place?`,
      hook2: () => "By the end of this short lesson, you will be able to explain it in your own words. Let's find the answer together.",
      intro1: (title: string) => `Today we are going to unpack: ${title}.`,
      intro2: () => "I will explain each key idea in short sentences, give an example, and finish with three things to remember.",
      pointPrefix: (n: number, total: number) => `Idea ${n} of ${total}:`,
      detailPrefixes: ["The document adds:", "One useful detail:", "Another point worth noting:", "Going a little deeper:"],
      deepPrefixes: ["A deeper detail from the document:", "One more detail to connect the ideas:", "For a fuller picture:"],
      exampleActual: (text: string) => `Here is an example from the document: ${text}`,
      exampleGeneric: (kw: string) => `Here is a simple illustration that I am adding myself, not from the original document: think of a everyday situation that involves ${kw}.`,
      exampleGeneric2: (kw: string) => `Your job is simply to point out where ${kw} appears and explain it using the exact idea from the document.`,
      question: (kw: string) => `Let's pause and check: how would you explain ${kw} in one short sentence of your own?`,
      hint: (kp: string) => `Hint: stick close to this idea: ${kp}. If you can say that in your own words, you have the core of it.`,
      deepThink: (title: string, k1: string, k2: string) => `Going deeper: step back and see how these ideas answer one big question: ${title}. When you review, connect ${k1} with ${k2} and explain the link in your own words.`,
      summaryIntro: () => "Let's wrap up. There are three key points to remember from this lesson.",
      summary1: (s: string) => `First: ${s}.`,
      summary2: (s: string) => `Second: ${s}.`,
      summary3: (s: string) => `And third: ${s}.`,
      bridgeNext1: (next: string) => `In the next lesson, we will explore: ${next}.`,
      bridgeNext2: () => "Before you move on, try the three quick questions to make sure this lesson has really sunk in.",
      bridgeLast: (title: string) => `You have reached the end of ${title}. Take the final three questions to lock in what you have learned.`,
      formula: (f: string, spoken: string) => `Here is a formula to remember: ${f}. Read aloud, it says: ${spoken}.`,
      board: {
        hookTitle: "A question to start",
        agendaTitle: "Today's plan",
        agendaSubtitle: "What we will learn and why",
        detailTitle: "A useful detail",
        deepTitle: "Going deeper",
        exampleTitle: "Illustration",
        exampleSourceTitle: "Example from the document",
        exampleBadge: "Added by the teacher",
        sourceBadge: "From the document",
        questionTitle: "Pause and think",
        hintBadge: "Hint",
        summaryTitle: "3 things to remember",
        summaryIntro: "Wrap-up",
        bridgeTitle: "Up next",
        finishTitle: "Course complete",
        finishLine: "Review with the final quiz.",
        formulaTitle: "Formula",
      },
    };
  }
  return {
    hook1: (title: string) => `Các em thân mến! Trước khi bắt đầu, hãy thử nghĩ xem: vì sao chủ đề “${title}” lại quan trọng đến vậy?`,
    hook2: () => "Chỉ cần vài phút tới, các em sẽ nắm được ý cốt lõi và có thể giải thích nó bằng lời của mình. Chúng ta cùng đi tìm câu trả lời nhé.",
    intro1: (title: string) => `Trong bài hôm nay, thầy sẽ cùng các em tìm hiểu: ${title}.`,
    intro2: () => "Thầy sẽ giải thích từng ý bằng câu ngắn, lấy ví dụ, dừng lại hỏi các em và chốt lại ba điều cần nhớ.",
    pointPrefix: (n: number, total: number) => `Ý thứ ${n} trong ${total} ý:`,
    detailPrefixes: ["Tài liệu nói rõ hơn:", "Một chi tiết đáng chú ý:", "Có thêm một ý quan trọng:", "Đi sâu hơn một chút:"],
    deepPrefixes: ["Đào sâu thêm từ tài liệu:", "Một chi tiết nữa giúp nối các ý lại với nhau:", "Để có bức tranh đầy đủ hơn:"],
    exampleActual: (text: string) => `Ví dụ trong tài liệu: ${text}`,
    exampleGeneric: (kw: string) => `Ví dụ minh họa thầy tự thêm, không nằm trong tài liệu gốc: hãy liên tưởng đến một tình huống trong đời sống có liên quan đến ${kw}.`,
    exampleGeneric2: (kw: string) => `Việc của em là chỉ ra ${kw} xuất hiện ở đâu trong tình huống đó, rồi giải thích bằng đúng ý mà tài liệu vừa nêu.`,
    question: (kw: string) => `Dừng lại một chút để kiểm tra xem mình đã hiểu chưa: em hãy thử giải thích ${kw} bằng lời của mình trong một câu ngắn.`,
    hint: (kp: string) => `Gợi ý của thầy: cứ bám vào ý “${kp}”. Chỉ cần diễn đạt được ý này bằng lời của mình, em đã nắm được phần cốt lõi rồi.`,
    deepThink: (title: string, k1: string, k2: string) => `Đào sâu thêm: hãy đặt các ý vừa học cạnh nhau và tự hỏi chúng cùng trả lời câu hỏi lớn nào của bài “${title}”. Khi ôn tập, em thử nối ${k1} với ${k2} và giải thích mối liên hệ đó bằng lời của mình.`,
    summaryIntro: () => "Tóm lại, hôm nay các em hãy nhớ ba ý chính sau đây.",
    summary1: (s: string) => `Ý thứ nhất: ${s}.`,
    summary2: (s: string) => `Ý thứ hai: ${s}.`,
    summary3: (s: string) => `Ý thứ ba: ${s}.`,
    bridgeNext1: (next: string) => `Ở bài tiếp theo, chúng ta sẽ cùng tìm hiểu: ${next}.`,
    bridgeNext2: () => "Trước khi sang bài mới, em hãy làm ba câu kiểm tra nhỏ để chắc rằng bài này đã thật sự nằm trong đầu mình nhé.",
    bridgeLast: (title: string) => `Đến đây, các em đã đi hết tài liệu “${title}”. Hãy làm ba câu kiểm tra cuối bài để tổng kết và ghi nhớ thật lâu nhé.`,
    formula: (f: string, spoken: string) => `Công thức cần nhớ là: ${f}. Đọc thành lời là: ${spoken}.`,
    board: {
      hookTitle: "Câu hỏi mở đầu",
      agendaTitle: "Hôm nay em học gì?",
      agendaSubtitle: "Mục tiêu của bài",
      detailTitle: "Chi tiết bổ sung",
      deepTitle: "Đào sâu từ tài liệu",
      exampleTitle: "Ví dụ minh họa",
      exampleSourceTitle: "Ví dụ trong tài liệu",
      exampleBadge: "Thầy tự thêm",
      sourceBadge: "Từ tài liệu",
      questionTitle: "Dừng lại & suy nghĩ",
      hintBadge: "Gợi ý",
      summaryTitle: "3 ý cần nhớ",
      summaryIntro: "Tổng kết bài",
      bridgeTitle: "Bài tiếp theo",
      finishTitle: "Hoàn thành tài liệu",
      finishLine: "Làm bài kiểm tra cuối để tổng kết nhé.",
      formulaTitle: "Công thức",
    },
  };
}

interface BuiltLessonBody {
  lesson: Lesson;
  text: string;
  usedSentences: SrcSentence[];
}

function composeLesson(
  chunk: LessonChunk,
  index: number,
  docId: string,
  docTitle: string,
  language: Language,
  nextLessonTitle: string | null,
  createdAt: string,
  knownIds: Set<string>,
): BuiltLessonBody {
  const T = buildTemplates(language);
  const B = T.board;
  const blocks = chunk.blocks;
  const text = blocksToText(blocks);
  const lessonIdBase = `les_${docId.replace(/^doc_/, "")}_${index + 1}`;
  const lessonId = knownIds.has(lessonIdBase) ? `${lessonIdBase}_${Date.now().toString(36).slice(-3)}` : lessonIdBase;
  knownIds.add(lessonId);

  // Gom câu nguồn kèm số trang, loại dòng rác (tiêu đề in hoa, dòng chấm điền, bảng bị nối chữ).
  const rawSentences: SrcSentence[] = [];
  for (const block of blocks) {
    if (block.kind === "formula" || looksLikeFormula(block.text)) continue;
    const sents = splitSentences(block.text);
    for (const s of sents) {
      const cleaned = cleanInlineText(s);
      if (cleaned.length < 18) continue;
      if (cleaned.split(/\s+/).length < 4) continue;
      rawSentences.push({
        text: cleaned,
        page: block.page,
        score: 0,
        index: rawSentences.length,
        quality: classifySourceSentence(cleaned),
      });
    }
  }
  // Không đưa dòng rác và dòng bảng ("ô 1 | ô 2 | ô 3") vào lời giảng: bảng đọc thành lời rất khó hiểu,
  // phần bảng vẫn còn nguyên trong kho tri thức để tra cứu / hỏi đáp.
  const teachable = rawSentences.filter((s) => s.quality !== "junk" && !s.text.includes(" | "));
  const baseSentences: SrcSentence[] =
    teachable.length > 0
      ? teachable
      : rawSentences.filter((s) => s.quality === "weak").map((s) => ({ ...s, quality: "weak" as SentenceQuality }));
  // Khử trùng lặp câu.
  const seen = new Set<string>();
  const uniqueAll = baseSentences.filter((s) => {
    const key = foldVietnamese(s.text).replace(/[^a-z0-9]/g, "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Có ít nhất 2 câu văn hoàn chỉnh thì chỉ soạn từ câu hoàn chỉnh; mảnh bullet cụt chỉ dùng khi tài liệu quá ít câu.
  const cleanCount = uniqueAll.filter((s) => s.quality === "clean").length;
  const uniqueSentences: SrcSentence[] = cleanCount >= 2 ? uniqueAll.filter((s) => s.quality === "clean") : uniqueAll;

  const keywordCorpus =
    uniqueSentences.length > 0 ? uniqueSentences.map((s) => s.text).join("\n") : text;
  const lessonKeywords = extractKeywords(keywordCorpus, { limit: 10, lang: language });
  const kwScore = new Map<string, number>();
  lessonKeywords.forEach((k, idx) => kwScore.set(k.folded, Math.max(0.6, 1.4 - idx * 0.1)));
  const total = uniqueSentences.length;
  for (const s of uniqueSentences) {
    s.score = scoreSourceSentence(s.text, s.index, total, kwScore) + (s.quality === "clean" ? 1.6 : -1.4);
  }

  // Chọn các ý cốt lõi (2–4 ý) theo điểm quan trọng, giữ nguyên thứ tự xuất hiện.
  const words = wordCount(text);
  const desiredCore = Math.min(4, Math.max(2, Math.round(words / 95)));
  const coreCount = Math.min(desiredCore, uniqueSentences.length);
  const ranked = [...uniqueSentences].sort((a, b) => b.score - a.score || a.index - b.index);
  const coreSet = new Set<SrcSentence>();
  const firstPick = uniqueSentences.find((s) => s.quality === "clean") ?? uniqueSentences[0];
  if (firstPick) coreSet.add(firstPick);
  for (const s of ranked) {
    if (coreSet.size >= coreCount) break;
    coreSet.add(s);
  }
  const core = [...coreSet].sort((a, b) => a.index - b.index);
  const coreKeys = new Set(core.map((s) => s.index));
  let rest = uniqueSentences.filter((s) => !coreKeys.has(s.index));

  // Lấy ví dụ có sẵn trong tài liệu (nếu có) để dùng thay ví dụ tự thêm.
  const actualExampleIdx = rest.findIndex((s) => /(^|\s)(ví dụ|chẳng hạn|for example|for instance|e\.g\.)/iu.test(s.text));
  let actualExample: SrcSentence | null = null;
  if (actualExampleIdx >= 0) {
    actualExample = rest[actualExampleIdx];
    rest = rest.filter((_, idx) => idx !== actualExampleIdx);
  }

  const restRanked = [...rest].sort((a, b) => b.score - a.score || a.index - b.index);
  const normalExtras = restRanked.slice(0, Math.min(3, restRanked.length));
  const normalExtraSet = new Set(normalExtras.map((s) => s.index));
  const deepExtras = restRanked.filter((s) => !normalExtraSet.has(s.index)).slice(0, 3);

  // Công thức trong bài.
  const formulas = blocks
    .filter((b) => b.kind === "formula" || (looksLikeFormula(b.text) && b.text.length <= 110))
    .map((b) => ({ formula: b.text.replace(/^\$+|\$+$/g, "").trim(), page: b.page }))
    .filter((f, i, arr) => f.formula && arr.findIndex((x) => x.formula === f.formula) === i)
    .slice(0, 2);

  const firstPage = blocks[0]?.page ?? 1;
  const lastPage = blocks[blocks.length - 1]?.page ?? firstPage;
  const pages = [...new Set(blocks.map((b) => b.page))].sort((a, b) => a - b);
  const sentences: Sentence[] = [];
  let seq = 0;
  const nextSentenceId = () => `${lessonId}_s${++seq}`;

  const push = (
    phase: Phase,
    difficulty: 1 | 2 | 3,
    bodyText: string,
    page: number,
    board: BoardNote,
    extra?: Partial<Sentence>,
  ) => {
    const clean = cleanInlineText(bodyText);
    if (!clean) return;
    if (difficulty !== 1 && sentences.length === 0) {
      // Không để mức bình thường / sâu mở đầu bằng câu không có ở mức dễ.
    }
    sentences.push({
      id: nextSentenceId(),
      text: clean,
      page: Math.max(1, page),
      phase,
      difficulty,
      board,
      ...extra,
    });
  };

  // ── BƯỚC 1: Mở đầu bằng câu hỏi / tình huống ──────────────────────────────
  push("hook", 1, T.hook1(chunk.title), firstPage, {
    kind: "hook",
    title: truncate(chunk.title, 68),
    subtitle: B.hookTitle,
    lines: [],
    badge: B.hookTitle,
  });
  push("hook", 1, T.hook2(), firstPage, {
    kind: "hook",
    title: truncate(chunk.title, 68),
    subtitle: B.hookTitle,
    lines: ["Học để hiểu và giải thích được bằng lời của mình"],
    badge: B.hookTitle,
  });

  // ── BƯỚC 2: Nói trước bài gồm gì và học để làm gì ─────────────────────────
  const keyPointList: string[] = [];
  const keyPointKeys = new Set<string>();
  const addKeyPoint = (text: string) => {
    if (keyPointList.length >= 3) return;
    const kp = keyPointOf(text, 132);
    const key = foldVietnamese(kp).replace(/[^a-z0-9]/g, "");
    if (!key || keyPointKeys.has(key)) return;
    keyPointKeys.add(key);
    keyPointList.push(kp);
  };
  for (const s of core) addKeyPoint(s.text);
  for (const s of ranked) addKeyPoint(s.text);
  const topicLabel = sentenceCaseAllCaps(chunk.title).replace(/[.!?…]+$/, "");
  if (keyPointList.length < 3) {
    addKeyPoint(
      language === "en"
        ? `The lesson “${topicLabel}” is built from the document “${docTitle}”.`
        : `Bài “${topicLabel}” được soạn từ tài liệu “${docTitle}”.`,
    );
  }
  if (keyPointList.length < 3) {
    addKeyPoint(
      language === "en"
        ? `Review the source pages of “${topicLabel}” before taking the quiz.`
        : `Em xem lại các trang nguồn của bài “${topicLabel}” trước khi làm bài kiểm tra.`,
    );
  }
  const keyPoints3 = keyPointList.slice(0, 3);

  push("intro", 1, T.intro1(chunk.title), firstPage, {
    kind: "agenda",
    title: B.agendaTitle,
    subtitle: B.agendaSubtitle,
    lines: keyPoints3,
    badge: `Bài ${index + 1}`,
  });
  push("intro", 1, T.intro2(), firstPage, {
    kind: "agenda",
    title: B.agendaTitle,
    subtitle: B.agendaSubtitle,
    lines: keyPoints3,
    badge: B.agendaSubtitle,
  });

  // ── BƯỚC 3: Giải thích từng ý, câu ngắn, ví dụ ────────────────────────────
  const kwIn = (sentence: string, fallback: string): string[] => {
    const found = extractKeywords(sentence, { limit: 4, lang: language }).map((k) => k.term);
    return found.length ? found.slice(0, 3) : [fallback];
  };

  core.forEach((src, idx) => {
    const pointNo = idx + 1;
    const spokenSrc = shortenForSpeech(src.text);
    push("explain", 1, `${T.pointPrefix(pointNo, core.length)} ${spokenSrc}`, src.page, {
      ...buildBoardForPoint(pointNo, core.length, chunk.title, src.text, keyPoints3[Math.min(idx, 2)]),
      chips: kwIn(src.text, lessonKeywords[0]?.term ?? chunk.title),
      badge: B.sourceBadge,
    }, { sourceText: src.text, grounded: true });
  });

  // Chi tiết bổ sung (mức bình thường)
  normalExtras.forEach((src, idx) => {
    const prefix = T.detailPrefixes[idx % T.detailPrefixes.length];
    push("explain", 2, `${prefix} ${shortenForSpeech(src.text)}`, src.page, {
      kind: "point",
      title: B.detailTitle,
      subtitle: truncate(chunk.title, 48),
      lines: [truncate(keyPointOf(src.text, 112), 110)],
      chips: kwIn(src.text, lessonKeywords[0]?.term ?? chunk.title),
      badge: B.sourceBadge,
    }, { sourceText: src.text, grounded: true });
  });

  // Công thức (nếu có)
  formulas.forEach((f) => {
    const spoken = formulaToSpeech(f.formula, language);
    push("explain", 2, T.formula(f.formula, spoken), f.page, {
      kind: "formula",
      title: B.formulaTitle,
      formula: f.formula,
      spokenFormula: spoken,
      lines: [truncate(spoken, 100)],
      badge: B.sourceBadge,
    }, { sourceText: f.formula, grounded: false });
  });

  // Ví dụ (mọi mức đều có)
  const mainKw = lessonKeywords[0]?.term ?? lessonKeywords[1]?.term ?? chunk.title;
  if (actualExample) {
    push("example", 1, T.exampleActual(shortenForSpeech(actualExample.text)), actualExample.page, {
      kind: "example",
      title: B.exampleSourceTitle,
      lines: [truncate(keyPointOf(actualExample.text, 116), 116)],
      badge: B.sourceBadge,
    }, { sourceText: actualExample.text, grounded: true });
  } else {
    push("example", 1, T.exampleGeneric(mainKw), firstPage, {
      kind: "example",
      title: B.exampleTitle,
      lines: [`Liên tưởng đến một tình huống có ${mainKw}`],
      badge: B.exampleBadge,
    });
    push("example", 2, T.exampleGeneric2(mainKw), firstPage, {
      kind: "example",
      title: B.exampleTitle,
      lines: [`Chỉ ra ${mainKw} trong tình huống đó`, "Giải thích bằng đúng ý trong tài liệu"],
      badge: B.exampleBadge,
    });
  }

  // Chi tiết mức sâu (chỉ hiện ở "Sâu hơn")
  deepExtras.forEach((src, idx) => {
    const prefix = T.deepPrefixes[idx % T.deepPrefixes.length];
    push("explain", 3, `${prefix} ${shortenForSpeech(src.text)}`, src.page, {
      kind: "point",
      title: B.deepTitle,
      subtitle: truncate(chunk.title, 48),
      lines: [truncate(keyPointOf(src.text, 112), 110)],
      chips: kwIn(src.text, lessonKeywords[0]?.term ?? chunk.title),
      badge: B.sourceBadge,
    }, { sourceText: src.text, grounded: true });
  });

  // Câu hỏi đào sâu mức sâu
  if (lessonKeywords.length >= 2) {
    push("explain", 3, T.deepThink(chunk.title, lessonKeywords[0].term, lessonKeywords[1].term), firstPage, {
      kind: "point",
      title: B.deepTitle,
      subtitle: "Kết nối các ý",
      lines: [`Nối “${truncate(lessonKeywords[0].term, 28)}” với “${truncate(lessonKeywords[1].term, 28)}”`],
      chips: [lessonKeywords[0].term, lessonKeywords[1].term],
      badge: "Tự suy luận",
    });
  }

  // ── BƯỚC 4: Dừng lại hỏi người học ────────────────────────────────────────
  const qKw = mainKw;
  const qText = T.question(qKw);
  const hintCore = core[0] ?? uniqueSentences[0];
  const qPage = hintCore?.page ?? firstPage;
  const hintText = T.hint(keyPoints3[0]);
  push("question", 1, qText, qPage, {
    kind: "question",
    title: B.questionTitle,
    question: qText,
    hint: hintText,
    chips: [qKw],
    badge: B.questionTitle,
  });
  push("question", 2, hintText, qPage, {
    kind: "question",
    title: B.questionTitle,
    question: qText,
    hint: hintText,
    chips: [qKw],
    badge: B.hintBadge,
  });

  // ── BƯỚC 5: Chốt 3 ý & nối sang bài sau ───────────────────────────────────
  push("summary", 1, T.summaryIntro(), firstPage, {
    kind: "summary",
    title: B.summaryTitle,
    subtitle: B.summaryIntro,
    lines: keyPoints3,
    badge: "Tóm tắt",
  });
  const summaryTexts = [T.summary1, T.summary2, T.summary3];
  for (let i = 0; i < 3; i++) {
    const src = core[Math.min(i, core.length - 1)] ?? uniqueSentences[0];
    push("summary", 1, summaryTexts[i](keyPoints3[i].replace(/[.…]+$/, "")), src?.page ?? lastPage, {
      kind: "summary",
      title: B.summaryTitle,
      subtitle: B.summaryIntro,
      lines: keyPoints3,
      highlightIndex: i,
      badge: "Tóm tắt",
    });
  }
  if (nextLessonTitle) {
    push("bridge", 1, T.bridgeNext1(nextLessonTitle), lastPage, {
      kind: "bridge",
      title: B.bridgeTitle,
      lines: [truncate(nextLessonTitle, 74)],
      badge: "Bài tiếp theo",
    });
    push("bridge", 1, T.bridgeNext2(), lastPage, {
      kind: "bridge",
      title: B.bridgeTitle,
      lines: [truncate(nextLessonTitle, 74)],
      badge: "Bài tiếp theo",
    });
  } else {
    push("bridge", 1, T.bridgeLast(docTitle), lastPage, {
      kind: "bridge",
      title: B.finishTitle,
      lines: [B.finishLine],
      badge: "Hoàn thành",
    });
  }

  // Kiểm tra đối chiếu nguồn: câu có dẫn nguồn phải trùng khớp từ khóa với bản gốc.
  const sourceCorpus = foldVietnamese(text + " " + formulas.map((f) => f.formula).join(" "));
  let checked = 0;
  let passed = 0;
  for (const s of sentences) {
    if (!s.sourceText) continue;
    checked += 1;
    const tokens = tokenize(s.sourceText).filter((w) => w.length >= 3 && !isStopword(w, language));
    const hits = tokens.filter((w) => sourceCorpus.includes(foldVietnamese(w))).length;
    const ok = tokens.length === 0 || hits / tokens.length >= 0.6;
    s.grounded = ok;
    if (ok) passed += 1;
  }
  const verification = { score: checked ? passed / checked : 1, checked: passed, total: checked };

  const normalSentences = sentences.filter((s) => s.difficulty <= 2);
  const estimatedMinutes = estimateMinutesForSentences(normalSentences);
  // Tóm tắt = câu văn đầy đủ, nguyên văn từ tài liệu (khác với 3 ý ngắn gọn ở keyPoints).
  const summaryFull = core
    .slice(0, 2)
    .map((s) => capitalizeFirst(cleanInlineText(s.text)))
    .filter((s, i, arr) => s && arr.indexOf(s) === i);
  const summary = summaryFull.length > 0 ? summaryFull : keyPoints3.slice(0, 1);
  const usedSentences = [...core, ...normalExtras, ...deepExtras, ...(actualExample ? [actualExample] : [])].sort((a, b) => a.index - b.index);

  const lesson: Lesson = {
    id: lessonId,
    documentId: docId,
    order: index + 1,
    title: chunk.title,
    summary,
    keyPoints: keyPoints3,
    pages,
    sourceExcerpt: truncate(
      usedSentences.map((s) => s.text).join(" "),
      1400,
    ),
    sentences,
    estimatedMinutes,
    verification,
    createdAt,
    updatedAt: createdAt,
  };
  return { lesson, text, usedSentences };
}

/* ══════════════════════════ 3. Sinh câu hỏi trắc nghiệm ══════════════════════════ */

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  const rand = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Ký tự tại ranh giới có dính vào từ/cụm không (cùng loại chữ hoặc cùng loại số). */
function isInsideToken(sentence: string, idx: number, length: number): boolean {
  const before = idx > 0 ? sentence[idx - 1] : "";
  const after = idx + length < sentence.length ? sentence[idx + length] : "";
  const first = sentence[idx] ?? "";
  const last = sentence[idx + length - 1] ?? "";
  const bothLetters = (a: string, b: string) => /\p{L}/u.test(a) && /\p{L}/u.test(b);
  const bothDigits = (a: string, b: string) => /\p{N}/u.test(a) && /\p{N}/u.test(b);
  if (bothLetters(before, first) || bothLetters(last, after)) return true;
  if (bothDigits(before, first) || bothDigits(last, after)) return true;
  return false;
}

/**
 * Tìm vị trí của từ khóa trong câu (không phân biệt hoa thường, chỉ khớp trọn từ/cụm,
 * không cắt giữa một từ như "trá" trong "trách").
 */
function findTermSpan(sentence: string, term: string): { start: number; end: number } | null {
  const t = term.trim();
  if (t.length < 2) return null;
  const re = new RegExp(escapeRegExp(t), "giu");
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence))) {
    if (m[0].length === 0) break;
    const start = m.index;
    const end = start + m[0].length;
    if (!isInsideToken(sentence, start, m[0].length)) return { start, end };
  }
  // Khớp không dấu (phòng trường hợp tài liệu viết hoa / thiếu dấu).
  const foldedSentence = foldVietnamese(sentence);
  const foldedTerm = foldVietnamese(t);
  if (foldedSentence.length === sentence.length && foldedTerm.length === t.length) {
    let from = 0;
    while (from <= foldedSentence.length - foldedTerm.length) {
      const idx = foldedSentence.indexOf(foldedTerm, from);
      if (idx < 0) break;
      if (!isInsideToken(sentence, idx, foldedTerm.length)) return { start: idx, end: idx + foldedTerm.length };
      from = idx + 1;
    }
  }
  return null;
}

function candidateWordsFromText(text: string, lang: Language): string[] {
  const tokens = text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) ?? [];
  return tokens.filter(
    (w) => w.length >= 3 && !isStopword(w, lang) && !/^\d+$/.test(w) && /[\p{L}]/u.test(w),
  );
}

function similarLengthSort(pool: string[], answer: string): string[] {
  const ACRONYM_RE = /^[A-ZĐ0-9]{2,8}$/;
  const isAcronym = ACRONYM_RE.test(answer);
  const ansWords = answer.split(/\s+/).length;
  return pool
    .filter((o) => foldVietnamese(o) !== foldVietnamese(answer) && !foldVietnamese(o).includes(foldVietnamese(answer)) && !foldVietnamese(answer).includes(foldVietnamese(o)))
    .map((o) => {
      let penalty = Math.abs(o.split(/\s+/).length - ansWords) * 2;
      const oIsAcronym = ACRONYM_RE.test(o) && /[A-ZĐ]/.test(o);
      // Đáp án là ký hiệu/công thức (CO2, ATP…) thì ưu tiên phương án nhiễu cùng dạng.
      if (isAcronym && !oIsAcronym) penalty += 8;
      if (!isAcronym && ACRONYM_RE.test(o)) penalty += 1.5;
      penalty += Math.abs(o.length - answer.length) / (isAcronym ? 4 : 12);
      return { o, penalty };
    })
    .sort((a, b) => a.penalty - b.penalty)
    .map((x) => x.o);
}

interface QuizCandidate {
  sentence: string;
  page: number;
  term: string;
  score: number;
  sourceText: string;
  customQuestion?: string;
}

export interface QuizBuildState {
  /** Các đáp án đã dùng ở những bài trước trong cùng tài liệu. */
  answers: Set<string>;
  /** Các câu hỏi (câu đã khoét trống) đã dùng ở những bài trước. */
  questions: Set<string>;
}

/** Từ quá chung / hư từ: không nên trở thành đáp án điền khuyết hay phương án nhiễu. */
const WEAK_BLANK_WORDS = new Set(
  `đợi mong cầu tìm kiếm năm tháng ngày giờ phút giây tin câu nội kết tạm đối viết đọc làm cho biết thấy nói bảo rằng này đó nào sao thế vậy cũng nhưng tuy dù nếu thì mà và hoặc với của trong ngoài trên dưới trước sau khi lúc nơi chốn người ta mình họ chúng các những một hai ba bốn phần bài mục ý ví dụ giải thích đáp án trả lời hỏi ghi chú lưu xem lại tiếp theo bằng cách về đến từ tại ở ra vào lên xuống qua sang cùng riêng chung thật rất quá lắm hơn kém nhất đầu cuối giữa dùng có được bị sẽ đã đang vẫn còn rồi chưa từng luôn thường hay đôi khi cả nhóm kháng dụng công sinh viên thông số ca tử liệu lượng loại gồm tập hành nghiên cứu nữa thực nhận thức nhân tăng giảm dẫn`
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => foldVietnamese(w)),
);

function isGoodBlankTerm(term: string): boolean {
  const t = term.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  if (t.length < 2) return false;
  if (!/\p{L}/u.test(t)) return false;
  if (/^\d+([.,]\d+)?$/.test(t)) return false;
  // Viết tắt / ký hiệu (AMR, WHO, CO2, ATP…): giữ được dù ngắn.
  if (/^[A-ZĐ0-9]{2,8}$/.test(t) && /[A-ZĐ]/.test(t)) return true;
  // Chuỗi số/ký hiệu trộn lẫn (mốc "2026", "[4]", "ttks 25-09", "4 95 triệu") không phải thuật ngữ điền khuyết.
  if (/\d/.test(t) && !/^[A-Za-zĐđ]{1,6}\d{1,4}$/.test(t)) return false;
  if (/-\d|\d\s*[-–%]/.test(t)) return false;
  if (t.length < 3) return false;
  const rawTokens = t.split(/\s+/).filter(Boolean);
  // Có token chỉ 1 ký tự thường là mảnh cắt ("truy v ấ", "A Kiểm...").
  if (rawTokens.some((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length <= 1)) return false;
  // Cụm tiếng Anh dài không dấu trong tài liệu tiếng Việt (trích dẫn/tiêu đề) dễ thành phương án nhiễu vô nghĩa.
  if (rawTokens.length >= 3 && !/[À-ỹ]/u.test(t) && !/^[A-Z0-9\s-]+$/.test(t)) return false;
  const foldedTokens = foldVietnamese(t).split(/\s+/).filter(Boolean);
  if (foldedTokens.length === 1) {
    const w = foldedTokens[0];
    if (w.length < 4) return false;
    if (WEAK_BLANK_WORDS.has(w)) return false;
    return true;
  }
  const words = t.split(/\s+/);
  // Cụm bắt đầu bằng hư từ / từ để hỏi thường là mảnh câu, không phải thuật ngữ.
  if (/^(của|các|những|một|và|hoặc|với|cho|trong|khi|thì|mà|nếu|vì|do|để|là|bị|được|có|không|này|đó|nhưng|cũng|rất|đã|sẽ|đang|tại|theo|về|từ|đến|ra|vào|lên|xuống|qua|sang|bằng|cùng|riêng|mỗi|mọi|tất|cả)\s+/iu.test(t)) {
    return false;
  }
  // Cụm toàn hư từ / từ quá chung.
  if (foldedTokens.every((w) => WEAK_BLANK_WORDS.has(w))) return false;
  // Cụm chứa ký hiệu lạc (ngoặc, gạch chéo, ngoặc kép…) không phải thuật ngữ sạch.
  if (/[()[\]{}"“”/:;]/.test(t)) return false;
  return words.length <= 4;
}

export function buildQuestions(
  lesson: Lesson,
  lessonText: string,
  docKeywords: Keyword[],
  allSourceSentences: { text: string; page: number }[],
  language: Language,
  sharedState: QuizBuildState = { answers: new Set(), questions: new Set() },
): Question[] {
  const lang = language;
  const lessonKws = extractKeywords(lessonText, { limit: 14, lang });
  const docKws = docKeywords.slice(0, 26);

  // Câu nguồn: ưu tiên câu đã dùng trong bài, bổ sung từ toàn tài liệu (đã lọc câu rác).
  const sentencePool: { text: string; page: number; score: number }[] = [];
  const seenSent = new Set<string>();
  const addSentence = (text: string, page: number, score: number) => {
    const clean = cleanInlineText(text);
    const key = foldVietnamese(clean).replace(/[^a-z0-9]/g, "");
    if (clean.length < 24 || key.length < 12 || seenSent.has(key)) return;
    if (clean.includes(" | ")) return;
    const quality = classifySourceSentence(clean);
    if (quality === "junk") return;
    const adjusted = quality === "clean" ? score : Math.max(0.3, score - 2.5);
    seenSent.add(key);
    sentencePool.push({ text: clean, page: Math.max(1, page), score: adjusted });
  };
  for (const s of lesson.sentences) {
    if (s.sourceText && s.sourceText.length >= 30 && s.phase === "explain") {
      addSentence(s.sourceText, s.page, 5 - s.difficulty * 0.4);
    }
  }
  for (const s of allSourceSentences) addSentence(s.text, s.page, 2.2);
  for (const s of lesson.sentences) {
    if (s.sourceText) addSentence(s.sourceText, s.page, 3);
  }
  if (sentencePool.length === 0) {
    for (const s of lesson.sentences) addSentence(s.text, s.page, 1);
  }
  sentencePool.sort((a, b) => b.score - a.score);

  const goodLessonKws = lessonKws.filter((k) => isGoodBlankTerm(k.term));
  const goodDocKws = docKws.filter((k) => isGoodBlankTerm(k.term));
  const kwPriority = [
    ...goodLessonKws,
    ...goodDocKws.filter((k) => !goodLessonKws.some((l) => l.folded === k.folded)),
  ];

  const candidates: QuizCandidate[] = [];
  const usedQuestionKeys = new Set<string>();
  const usedTerms = new Set<string>();
  const globalQuestionKey = (blanked: string) => foldVietnamese(blanked).replace(/[^a-z0-9]/g, "");

  const tryAddCandidate = (
    sentence: string,
    page: number,
    term: string,
    score: number,
    sourceText = sentence,
    opts: { reuseGlobalAnswer?: boolean; reuseGlobalQuestion?: boolean } = {},
  ): boolean => {
    const t = term.trim();
    if (!isGoodBlankTerm(t)) return false;
    const tFolded = foldVietnamese(t);
    if (usedTerms.has(tFolded)) return false;
    if (!opts.reuseGlobalAnswer && sharedState.answers.has(tFolded)) return false;
    const span = findTermSpan(sentence, t);
    if (!span) return false;
    // Không để lộ đáp án trong phần câu hỏi.
    const blanked = sentence.slice(0, span.start) + "_____" + sentence.slice(span.end);
    if (foldVietnamese(blanked).includes(tFolded)) return false;
    const qKey = globalQuestionKey(blanked);
    if (!qKey || usedQuestionKeys.has(qKey)) return false;
    if (!opts.reuseGlobalQuestion && sharedState.questions.has(qKey)) return false;
    usedQuestionKeys.add(qKey);
    usedTerms.add(tFolded);
    // Giữ cách viết trong câu làm đáp án để khớp ngữ cảnh.
    const answerSurface = sentence.slice(span.start, span.end);
    candidates.push({ sentence: blanked, page: Math.max(1, page), term: answerSurface, score, sourceText });
    return true;
  };

  // Lượt 1: câu chứa từ khóa rõ nghĩa của bài / tài liệu, mỗi đáp án dùng một lần.
  for (const s of sentencePool) {
    if (candidates.length >= 6) break;
    for (const kw of kwPriority) {
      if (tryAddCandidate(s.text, s.page, kw.term, s.score + kw.score * 0.4)) break;
    }
  }
  // Lượt 2: nới lỏng — thử từ khóa khác (kể cả đáp án đã xuất hiện ở câu khác trong tài liệu).
  if (candidates.length < 3) {
    for (const s of sentencePool) {
      if (candidates.length >= 6) break;
      for (const kw of [...goodLessonKws, ...goodDocKws]) {
        if (tryAddCandidate(s.text, s.page, kw.term, s.score + 0.2)) break;
      }
    }
  }
  // Lượt 3: câu không có từ khóa top -> chọn cụm/từ nổi bật trong câu (vẫn phải rõ nghĩa).
  if (candidates.length < 3) {
    for (const s of sentencePool) {
      if (candidates.length >= 6) break;
      let added = false;
      const kws = extractKeywords(s.text, { limit: 4, lang }).filter((k) => isGoodBlankTerm(k.term));
      for (const kw of kws) {
        if (tryAddCandidate(s.text, s.page, kw.term, 1 + kw.score * 0.2)) {
          added = true;
          break;
        }
      }
      if (!added) {
        const words = candidateWordsFromText(s.text, lang)
          .filter((w) => isGoodBlankTerm(w))
          .sort((a, b) => b.length - a.length);
        for (const w of words.slice(0, 3)) {
          if (tryAddCandidate(s.text, s.page, w, 1)) break;
        }
      }
    }
  }
  // Lượt 4: dùng ý chính / câu giảng nếu tài liệu quá ngắn.
  if (candidates.length < 3) {
    for (const s of lesson.sentences) {
      if (candidates.length >= 6) break;
      const kws = extractKeywords(s.text, { limit: 4, lang }).filter((k) => isGoodBlankTerm(k.term));
      for (const kw of kws.slice(0, 2)) {
        if (tryAddCandidate(s.text, s.page, kw.term, 0.8, s.sourceText ?? s.text)) break;
      }
    }
  }
  // Lượt 5: dùng lại đáp án của bài trước (nhưng vẫn ở câu khác) nếu thiếu câu hỏi.
  if (candidates.length < 3) {
    for (const s of sentencePool) {
      if (candidates.length >= 6) break;
      for (const kw of [...goodLessonKws, ...goodDocKws]) {
        if (tryAddCandidate(s.text, s.page, kw.term, s.score, s.text, { reuseGlobalAnswer: true })) break;
      }
    }
  }
  // Lượt 6: câu tóm tắt dạng điền từ (trường hợp tài liệu cực ngắn).
  if (candidates.length < 3) {
    const fallbackSentences = [
      ...lesson.keyPoints.map((k, i) => ({ text: k, page: lesson.pages[Math.min(i, lesson.pages.length - 1)] ?? 1 })),
      ...lesson.sentences.filter((s) => s.phase === "summary").map((s) => ({ text: s.text, page: s.page })),
    ];
    for (const s of fallbackSentences) {
      if (candidates.length >= 6) break;
      const kws = extractKeywords(s.text, { limit: 4, lang }).filter((k) => isGoodBlankTerm(k.term));
      for (const kw of kws) {
        if (candidates.length >= 6) break;
        if (tryAddCandidate(s.text, s.page, kw.term, 0.5, s.text, { reuseGlobalAnswer: true })) break;
      }
    }
  }
  // Lượt 7: cuối cùng mới cho phép trùng câu hỏi cũ nếu tài liệu không còn gì khác.
  if (candidates.length < 3) {
    for (const s of sentencePool) {
      if (candidates.length >= 6) break;
      for (const kw of [...goodLessonKws, ...goodDocKws]) {
        if (
          tryAddCandidate(s.text, s.page, kw.term, s.score, s.text, {
            reuseGlobalAnswer: true,
            reuseGlobalQuestion: true,
          })
        ) {
          break;
        }
      }
    }
  }

  const title = lesson.title;
  // Nếu vẫn chưa đủ 3 câu (tài liệu chỉ 1–2 câu rất ngắn), hỏi về chủ đề / ý chính của bài.
  if (candidates.length < 3) {
    const optionsPool = [
      ...goodLessonKws.map((k) => k.term),
      ...goodDocKws.map((k) => k.term),
      ...candidateWordsFromText(lessonText + " " + title, lang).filter((w) => isGoodBlankTerm(w)),
    ];
    const fillerTerms = similarLengthSort(optionsPool, title).filter((t) => isGoodBlankTerm(t)).slice(0, 3);
    const topicQuestion =
      lang === "en" ? `Which topic is the main focus of this lesson?` : `Chủ đề chính mà bài học này tập trung giải thích là gì?`;
    let guard = 0;
    while (candidates.length < 3 && guard < 4) {
      guard += 1;
      const idx = candidates.length;
      if (idx === 0) {
        const qKey = foldVietnamese(topicQuestion);
        if (usedQuestionKeys.has(qKey) || sharedState.questions.has(qKey)) break;
        usedQuestionKeys.add(qKey);
        candidates.push({
          sentence: "",
          page: lesson.pages[0] ?? 1,
          term: title,
          score: 0,
          sourceText: title,
          customQuestion: topicQuestion,
        });
      } else {
        const kp = lesson.keyPoints[idx - 1] ?? fillerTerms[idx - 1] ?? title;
        const reviewQ =
          lang === "en"
            ? `Review question ${idx}: which idea is emphasised in “${truncate(title, 48)}”?`
            : `Câu ôn tập ${idx}: ý nào được nhấn mạnh trong bài “${truncate(title, 48)}”?`;
        const rk = foldVietnamese(reviewQ);
        if (usedQuestionKeys.has(rk) || sharedState.questions.has(rk)) break;
        usedQuestionKeys.add(rk);
        candidates.push({
          sentence: "",
          page: lesson.pages[0] ?? 1,
          term: kp,
          score: 0,
          sourceText: kp,
          customQuestion: reviewQ,
        });
      }
    }
  }

  const chosen = [...candidates].sort((a, b) => b.score - a.score).slice(0, 3);

  const keywordPool = dedupeFold([
    ...lessonKws.map((k) => k.term),
    ...docKws.map((k) => k.term),
  ]).filter((t) => isGoodBlankTerm(t));
  const rawWordsPool = dedupeFold(candidateWordsFromText(lessonText, lang)).filter((w) => isGoodBlankTerm(w));
  const allWordsPool = dedupeFold([...rawWordsPool, ...keywordPool]);
  const keywordTokenSet = new Set(keywordPool.flatMap((k) => foldVietnamese(k).split(/\s+/)));
  const questions: Question[] = [];

  const registerChosen = (c: QuizCandidate, answer: string) => {
    sharedState.answers.add(foldVietnamese(answer));
  };

  for (let i = 0; i < chosen.length && i < 3; i++) {
    const c = chosen[i];
    const answer = c.term.trim();
    registerChosen(c, answer);
    if (c.sentence) sharedState.questions.add(globalQuestionKey(c.sentence));
    else if (c.customQuestion) sharedState.questions.add(foldVietnamese(c.customQuestion));

    const answerFold = foldVietnamese(answer);
    const answerTokens = new Set(answerFold.split(/\s+/));
    const isGoodDistractor = (d: string): boolean => {
      const raw = d.trim();
      if (!raw || !isGoodBlankTerm(raw)) return false;
      const f = foldVietnamese(raw);
      if (!f || f === answerFold) return false;
      if (f.includes(answerFold) || answerFold.includes(f)) return false;
      if (isStopword(raw, lang)) return false;
      const tokens = f.split(/\s+/);
      if (tokens.length === 1) {
        if (answerTokens.has(f)) return false;
        // Từ đơn chỉ là một mảnh của thuật ngữ khác (vd "Quang" trong "quang hợp") thì không dùng.
        if (keywordTokenSet.has(f) && !keywordPool.some((k) => foldVietnamese(k) === f)) return false;
        if (WEAK_BLANK_WORDS.has(f)) return false;
      }
      return true;
    };

    const distractors: string[] = [];
    const pushDistractor = (d: string) => {
      if (distractors.length >= 3) return;
      if (!isGoodDistractor(d)) return;
      const f = foldVietnamese(d);
      if (distractors.some((x) => foldVietnamese(x) === f)) return;
      distractors.push(d.trim());
    };

    if (!c.sentence && lesson.keyPoints.length >= 3 && lesson.keyPoints.includes(answer)) {
      // Câu hỏi ôn tập dạng ý chính: phương án nhiễu là các ý chính khác của bài.
      for (const kp of lesson.keyPoints) {
        if (foldVietnamese(kp) !== answerFold) pushDistractor(kp);
      }
    }
    if (distractors.length < 3) {
      for (const d of similarLengthSort(keywordPool, answer)) pushDistractor(d);
    }
    if (distractors.length < 3) {
      for (const d of similarLengthSort(rawWordsPool, answer)) pushDistractor(d);
    }
    // Nếu thiếu phương án nhiễu, dùng các từ/cụm khác trong tài liệu.
    for (const d of [...keywordPool, ...rawWordsPool]) {
      if (distractors.length >= 3) break;
      const f = foldVietnamese(d);
      if (f === answerFold || f.includes(answerFold) || answerFold.includes(f)) continue;
      if (distractors.some((x) => foldVietnamese(x) === f)) continue;
      pushDistractor(d);
    }
    while (distractors.length < 3) {
      distractors.push(lang === "en" ? `None of the above (${distractors.length + 1})` : `Phương án không liên quan ${distractors.length + 1}`);
    }
    const optionsRaw = [answer, ...distractors.slice(0, 3)];
    const seed = hashSeed(`${lesson.id}_${i}_${c.sentence}_${answer}`);
    let options = seededShuffle(optionsRaw, seed);
    // Đảm bảo các phương án không trùng nhau sau khi chuẩn hóa.
    const uniq: string[] = [];
    for (const o of options) {
      const f = foldVietnamese(o);
      if (!uniq.some((u) => foldVietnamese(u) === f)) uniq.push(o);
    }
    if (uniq.length < 4) {
      for (const extra of allWordsPool) {
        if (uniq.length >= 4) break;
        const f = foldVietnamese(extra);
        if (!uniq.some((u) => foldVietnamese(u) === f)) uniq.push(extra);
      }
    }
    options = uniq.slice(0, 4);
    if (!options.includes(answer)) options[0] = answer;
    const finalCorrect = Math.max(0, options.indexOf(answer));

    let questionText: string;
    if (c.customQuestion) {
      questionText = c.customQuestion;
    } else if (lang === "en") {
      questionText = `According to the document, which word or phrase best completes the sentence?\n“${c.sentence}”`;
    } else {
      questionText = `Theo tài liệu, cụm từ nào còn thiếu trong câu sau?\n“${c.sentence}”`;
    }
    const originalSentence = c.sentence ? c.sentence.replace("_____", answer) : c.sourceText;
    const explanation =
      lang === "en"
        ? `The document states: “${originalSentence}” (page ${c.page}). The key term to remember is “${answer}”.`
        : `Tài liệu nêu rõ: “${originalSentence}” (trang ${c.page}). Từ khóa cần nhớ ở đây là “${answer}”.`;
    questions.push({
      id: `${lesson.id}_q${i + 1}`,
      lessonId: lesson.id,
      order: i + 1,
      question: questionText,
      options,
      answer: finalCorrect,
      explanation,
      page: c.page,
      skill: "comprehension",
    });
  }

  // Đảm bảo luôn đủ 3 câu hỏi (trường hợp tài liệu gần như không có câu nào dùng được).
  while (questions.length < 3) {
    const n = questions.length + 1;
    const kps = lesson.keyPoints.length > 0 ? lesson.keyPoints : [lesson.title];
    const answer = kps[(n - 1) % kps.length] ?? lesson.title;
    const q =
      lang === "en"
        ? `Review question ${n}: which idea is emphasised in “${truncate(lesson.title, 48)}”?`
        : `Câu ôn tập ${n}: ý nào được nhấn mạnh trong bài “${truncate(lesson.title, 48)}”?`;
    const answerFold = foldVietnamese(answer);
    const rawOpts: string[] = [answer];
    const addOpt = (o: string) => {
      if (rawOpts.length >= 4) return;
      const f = foldVietnamese(o);
      if (!f || f === answerFold || rawOpts.some((x) => foldVietnamese(x) === f)) return;
      rawOpts.push(o);
    };
    for (const kp of kps) {
      if (foldVietnamese(kp) !== answerFold) addOpt(kp);
    }
    for (const d of [...keywordPool, ...rawWordsPool, ...lessonKws.map((k) => k.term), ...docKws.map((k) => k.term)]) {
      if (rawOpts.length >= 4) break;
      if (foldVietnamese(d) !== answerFold && !answerFold.includes(foldVietnamese(d)) && !foldVietnamese(d).includes(answerFold)) {
        addOpt(d);
      }
    }
    let k = 2;
    while (rawOpts.length < 4) {
      rawOpts.push(lang === "en" ? `Another option (${k})` : `Phương án khác (${k})`);
      k += 1;
    }
    const opts = seededShuffle(rawOpts, hashSeed(q + answer));
    const correct = Math.max(0, opts.findIndex((o) => o === answer));
    sharedState.answers.add(answerFold);
    questions.push({
      id: `${lesson.id}_q${n}`,
      lessonId: lesson.id,
      order: n,
      question: q,
      options: opts,
      answer: correct,
      explanation:
        lang === "en"
          ? `This idea is summarised in the lesson: “${answer}” (page ${lesson.pages[0] ?? 1}).`
          : `Đây là ý được tóm tắt trong bài: “${answer}” (trang ${lesson.pages[0] ?? 1}).`,
      page: lesson.pages[0] ?? 1,
    });
  }
  return questions;
}

function dedupeFold(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const t = item.trim();
    const f = foldVietnamese(t);
    if (!f || seen.has(f)) continue;
    seen.add(f);
    out.push(t);
  }
  return out;
}

/* ══════════════════════════ 4. Entry: dựng toàn bộ khóa học ══════════════════════════ */

export interface BuiltLesson {
  lesson: Lesson;
  questions: Question[];
}

export interface BuiltCourse {
  lessons: BuiltLesson[];
  language: Language;
  keywords: Keyword[];
}

export function buildCourseFromPages(args: {
  docId: string;
  title: string;
  pages: ExtractedPage[];
  language: Language;
  now?: string;
}): BuiltCourse {
  const { docId, title, pages, language } = args;
  const now = args.now ?? new Date().toISOString();
  const chunks = splitIntoSections(pages, title);
  if (chunks.length === 0) return { lessons: [], language, keywords: [] };

  const fullText = chunks.map((c) => blocksToText(c.blocks)).join("\n");
  // Bỏ URL khỏi văn bản trích khóa để không sinh "từ khóa" từ đường dẫn.
  const docKeywords = extractKeywords(fullText.replace(/https?:\/\/\S+|www\.\S+/g, " "), {
    limit: 26,
    lang: language,
  });
  const allSourceSentences: { text: string; page: number }[] = [];
  for (const c of chunks) {
    for (const b of c.blocks) {
      if (b.kind === "formula" || looksLikeFormula(b.text)) continue;
      for (const s of splitSentences(b.text)) {
        if (s.length >= 22) allSourceSentences.push({ text: s, page: b.page });
      }
    }
  }

  const knownIds = new Set<string>();
  const quizState: QuizBuildState = { answers: new Set(), questions: new Set() };
  const built: BuiltLesson[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const nextTitle = i + 1 < chunks.length ? chunks[i + 1].title : null;
    const body = composeLesson(chunks[i], i, docId, title, language, nextTitle, now, knownIds);
    const questions = buildQuestions(
      body.lesson,
      body.text,
      docKeywords,
      allSourceSentences,
      language,
      quizState,
    );
    built.push({ lesson: body.lesson, questions });
  }
  return { lessons: built, language, keywords: docKeywords };
}
