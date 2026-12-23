/** Tiện ích xử lý văn bản tiếng Việt / tiếng Anh cho bộ soạn bài cục bộ. */

const VI_STOPWORDS = new Set(
  `a à ạ ai anh an bà bài bạn bằng bị bên bên cạnh bởi các cách cái cần càng cậu cho chúng có cùng cũng chỉ chiếc còn của cũng đã đang đây để đến đều điều đó được gì giờ hay hãy hoặc học hơn khi không là lại lên mỗi mình một nào này nên nếu ngay như nhưng những nơi nữa nếu ở của ông ra rằng rất rồi sẽ sinh sự tại theo thì theo thấy thế thể thời trong trên tới từ và vào vẫn vậy vì việc với vừa về ý em thầy cô cháu con chị tôi ta mình họ nó gì nào sao thế nào bao nhiêu như thế rất quá lắm thật đã từng đều cần phải nên chưa vui mới cũ rồi còn nữa nhé nhỉ ạ thưa vâng dạ được bộ phận việc làm cho bởi vì do nên hễ mà tuy dù bất kỳ tất cả mọi vài đôi khi thường luôn đôi lúc có thể chính ngay cả chỉ riêng cả đợi mong cầu tìm kiếm toàn nơi chốn đáp gợi năm tháng ngày giờ phút giây`
    .split(/\s+/)
    .filter(Boolean),
);

const EN_STOPWORDS = new Set(
  `a an the and or but if then than that this these those of to in on at by for from with without into over under about as is are was were be been being am do does did done have has had having can could should would may might must will shall not no nor so too very just also only more most less least such each every any some all both either neither other another it its they them their he she his her we us our you your i me my one two three first second next last using used use used via per etc`.split(
    /\s+/,
  ),
);

export function foldVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function detectLanguage(text: string): "vi" | "en" {
  const sample = text.slice(0, 4000).toLowerCase();
  const viSpecific = (sample.match(/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/g) ?? []).length;
  if (viSpecific >= 12) return "vi";
  const viCommon = (sample.match(/\b(và|của|là|trong|được|cho|với|các|những|một|không|người|khi)\b/g) ?? []).length;
  const enCommon = (sample.match(/\b(the|and|of|to|in|is|are|for|with|that|this|from|by|as|be)\b/g) ?? []).length;
  if (viSpecific > 3 || viCommon > enCommon) return "vi";
  return enCommon > 2 ? "en" : "vi";
}

export function normalizeForSearch(input: string): string {
  return foldVietnamese(input)
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanInlineText(input: string): string {
  let s = input
    .replace(/\u00ad/g, "")
    .replace(/\u200b/g, "")
    .replace(/\uFEFF/g, "")
    .replace(/\r/g, "\n")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`~#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Bỏ khoảng trắng thừa trước dấu câu.
  s = s.replace(/\s+([,.;:!?…%)])/g, "$1").replace(/([(\[])\s+/g, "$1");
  // Thêm khoảng trắng sau dấu câu nếu dính liền (trừ dấu thập phân / tỷ lệ kẹp giữa chữ số: 4,95 — 1:2).
  s = s.replace(/([.!?;:])(?=[A-ZÀ-Ỹa-zà-ỹ])/gu, "$1 ");
  s = s.replace(/([,;:])(?!\d)(?=\S)/g, "$1 ");
  return s.replace(/\s+/g, " ").trim();
}

const ABBREVIATIONS = [
  "TP.HCM",
  "TP.",
  "TS.",
  "PGS.",
  "ThS.",
  "GS.",
  "BS.",
  "KS.",
  "Q.",
  "H.",
  "P.",
  "N.",
  "T.",
  "VD.",
  "v.v.",
  "v.d.",
  "e.g.",
  "i.e.",
  "Mr.",
  "Mrs.",
  "Ms.",
  "Dr.",
  "St.",
  "No.",
  "Vol.",
  "NXB.",
  "tr.",
  "Tr.",
];

export function stripListMarker(line: string): string {
  return line
    .replace(/^\s*(?:[-–—•●▪◦*]+|\d{1,2}[.)]|[a-z][.)]|\([0-9a-zA-Z]{1,3}\))\s+/u, "")
    .trim();
}

/** Tách đoạn văn thành câu, giữ dấu câu và xử lý viết tắt / số thập phân. */
export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\r/g, "\n");
  const chunks = cleaned
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const result: string[] = [];
  for (const rawChunk of chunks) {
    let chunk = cleanInlineText(stripListMarker(rawChunk));
    if (!chunk) continue;
    // Bảo vệ viết tắt & số thập phân khỏi bị cắt câu.
    const placeholders: string[] = [];
    const protect = (match: string) => {
      const token = `\u0001${placeholders.length}\u0002`;
      placeholders.push(match);
      return token;
    };
    chunk = chunk.replace(/\b\d+\.\d+\b/g, protect);
    for (const abbr of ABBREVIATIONS) {
      if (chunk.includes(abbr)) {
        chunk = chunk.split(abbr).join(protect(abbr));
      }
    }
    const parts = chunk.split(/(?<=[.!?…])\s+(?=["“'(\[]?[\p{Lu}\p{N}])/gu);
    for (let part of parts) {
      part = part
        .replace(/\u0001(\d+)\u0002/g, (_, i) => placeholders[Number(i)] ?? "")
        .trim();
      if (!part) continue;
      // Gộp mảnh quá ngắn vào câu trước nếu có.
      if (part.length < 12 && result.length > 0 && !/[.!?…]$/.test(part)) {
        result[result.length - 1] += " " + part;
      } else if (part.replace(/[^A-Za-zÀ-ỹ0-9]/g, "").length >= 4) {
        result.push(part);
      }
    }
  }
  return result;
}

export function hasVietnameseDiacritics(text: string): boolean {
  return /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i.test(
    text,
  );
}

export function tokenize(text: string): string[] {
  return (
    cleanInlineText(text)
      .toLowerCase()
      .match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) ?? []
  );
}

export function isStopword(word: string, lang: "vi" | "en" = "vi"): boolean {
  const w = word.toLowerCase();
  if (VI_STOPWORDS.has(w)) return true;
  if (lang === "en" || !hasVietnameseDiacritics(w)) {
    if (EN_STOPWORDS.has(w)) return true;
  }
  return false;
}

export function wordCount(text: string): number {
  return tokenize(text).length;
}

export function truncate(text: string, max: number): string {
  const clean = cleanInlineText(text);
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > max * 0.55 ? slice.slice(0, lastSpace) : slice).trim() + "…";
}

export function shortenForSpeech(text: string): string {
  const clean = cleanInlineText(text);
  const sentences = splitSentences(clean);
  if (sentences.length <= 1) return clean;
  const first = sentences[0];
  return first.length >= 24 ? first : sentences.slice(0, 2).join(" ");
}

const DANGLING_WORDS = new Set([
  "và",
  "hoặc",
  "của",
  "là",
  "có",
  "trong",
  "với",
  "cho",
  "để",
  "mà",
  "khi",
  "do",
  "vì",
  "nên",
  "nhưng",
  "các",
  "những",
  "một",
  "cũng",
  "được",
  "bị",
  "từ",
  "đến",
  "tại",
  "ở",
  "ra",
  "vào",
  "lên",
  "xuống",
  "qua",
  "sang",
  "bằng",
  "theo",
  "về",
  "rằng",
  "nếu",
  "thì",
  "vẫn",
  "còn",
  "đã",
  "sẽ",
  "đang",
]);

/** Rút gọn thành một ý ngắn để hiển thị trên bảng / thẻ tóm tắt (ưu tiên cắt ở ranh giới câu hoặc mệnh đề). */
export function keyPointOf(sentence: string, max = 132): string {
  let s = cleanInlineText(sentence);
  // Bỏ các cụm dẫn nhập mang tính hành chính.
  s = s.replace(/^(Tuy nhiên|Do đó|Vì vậy|Ngoài ra|Bên cạnh đó|Đồng thời|Hơn nữa|Thứ nhất|Thứ hai|Thứ ba|Đầu tiên|Cuối cùng)\s*,?\s*/iu, "");
  // Bỏ chú thích trong ngoặc nếu quá dài.
  s = s.replace(/\s*\([^)]{45,}\)/g, "");
  if (s.length <= max) return capitalizeFirst(s);
  const window = s.slice(0, max);
  // 1) Kết thúc trọn một câu nếu có dấu kết câu trong khoảng cuối.
  const sentenceStop = Math.max(window.lastIndexOf(". "), window.lastIndexOf("! "), window.lastIndexOf("? "));
  if (sentenceStop > max * 0.5) {
    return capitalizeFirst(s.slice(0, sentenceStop + 1).trim());
  }
  // 2) Cắt ở ranh giới mệnh đề (chấm phẩy, hai chấm, dấu phẩy) và bỏ dấu câu cuối.
  const clauseStop = Math.max(window.lastIndexOf("; "), window.lastIndexOf(": "), window.lastIndexOf(", "));
  if (clauseStop > max * 0.5) {
    return capitalizeFirst(window.slice(0, clauseStop).replace(/[,;:.\s]+$/, "")) + "…";
  }
  // 3) Cắt theo từ, không để sót từ nối lửng củng hoặc ngoặc chưa đóng.
  let cut = window.slice(0, window.lastIndexOf(" "));
  const openParen = cut.lastIndexOf("(");
  if (openParen > 0 && cut.indexOf(")", openParen) < 0) cut = cut.slice(0, openParen).trim();
  const words = cut.split(/\s+/);
  while (words.length > 3 && DANGLING_WORDS.has(words[words.length - 1].toLowerCase())) words.pop();
  return capitalizeFirst(words.join(" ").replace(/[,;:.\s]+$/, "")) + "…";
}

export function capitalizeFirst(s: string): string {
  const t = s.trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export interface Keyword {
  term: string;
  folded: string;
  score: number;
  count: number;
}

interface KeywordOptions {
  limit?: number;
  lang?: "vi" | "en";
  exclude?: string[];
}

/**
 * Trích từ khóa / thuật ngữ bằng thống kê n-gram (1–3 từ) kèm tín hiệu
 * viết hoa, định nghĩa ("gọi là", "là") và tần suất.
 */
export function extractKeywords(text: string, options: KeywordOptions = {}): Keyword[] {
  const { limit = 12, lang = detectLanguage(text), exclude = [] } = options;
  const excludeFolded = new Set(exclude.map((e) => foldVietnamese(e)));
  // Tách ô bảng ("a | b | c") thành từng mảnh để cụm từ khóa không vắt qua nhiều ô.
  const sentences = splitSentences(text)
    .flatMap((s) => (s.includes(" | ") ? s.split(" | ") : [s]))
    .map((s) => s.replace(/^[•●▪◦]+\s*/, "").trim())
    .filter((s) => wordCount(s) >= 3)
    // Bỏ dòng trích dẫn / danh mục tài liệu tham khảo và nhãn đường dẫn ("WHO – Antimicrobial resistance:").
    .filter((s) => !/^\s*(?:\[\d+\]|tài liệu tham khảo|nguồn tham khảo|nguồn\s*:|references?\b)/iu.test(s))
    .filter((s) => !/(?:https?:\/\/|doi\.org|www\.)/i.test(s))
    .filter((s) => !(s.length <= 90 && s.endsWith(":")));
  const stats = new Map<
    string,
    { surface: Map<string, number>; count: number; boosted: number; n: number; score: number }
  >();

  for (const sentence of sentences) {
    const cleaned = cleanInlineText(sentence);
    const lowerTokens = cleaned.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) ?? [];
    const words = lowerTokens.map((w) => w.toLowerCase());
    const n = words.length;
    for (let size = 1; size <= 3; size++) {
      for (let i = 0; i + size <= n; i++) {
        const slice = words.slice(i, i + size);
        if (size > 1 && slice.some((w) => isStopword(w, lang))) continue;
        if (isStopword(slice[0], lang) || isStopword(slice[slice.length - 1], lang)) continue;
        if (slice.every((w) => /^\d+$/.test(w))) continue;
        const termLower = slice.join(" ");
        const folded = foldVietnamese(termLower);
        if (folded.length < 3) continue;
        if (size === 1 && folded.length < 3) continue;
        // Bỏ qua từ quá ngắn / thuần số.
        if (/^\d+$/.test(folded)) continue;
        let entry = stats.get(folded);
        if (!entry) {
          entry = { surface: new Map(), count: 0, boosted: 0, n: size, score: 0 };
          stats.set(folded, entry);
        }
        entry.count += 1;
        const surface = lowerTokens.slice(i, i + size).join(" ");
        entry.surface.set(surface, (entry.surface.get(surface) ?? 0) + 1);
        // Tín hiệu viết hoa giữa câu (tên riêng / thuật ngữ).
        if (i > 0) {
          const first = lowerTokens[i];
          if (first && /^\p{Lu}/u.test(first) && !/^\p{Lu}+$/u.test(first)) {
            entry.boosted += 1.5;
          }
          if (first && /^[A-ZĐ]{2,6}$/.test(first)) entry.boosted += 2;
        }
        // Tín hiệu định nghĩa.
        const prev = i > 0 ? words[i - 1] : "";
        if (["là", "gọi", "gồm", "gọi là", "khái niệm", "định nghĩa"].includes(prev)) {
          entry.boosted += 1.4;
        }
        if (/[A-Za-z]/.test(termLower) && /^[A-Z]{2,6}$/.test(lowerTokens[i] ?? "")) entry.boosted += 1;
      }
    }
  }

  const raw: Keyword[] = [];
  for (const [folded, entry] of stats) {
    if (excludeFolded.has(folded)) continue;
    // Tần suất tối thiểu: cụm càng dài càng dễ xuất hiện 1 lần vẫn có giá trị.
    if (entry.count < 2 && entry.boosted < 1.2 && entry.n === 1) continue;
    // Từ đơn không có tín hiệu gì đặc biệt và chỉ xuất hiện 1 lần -> loại.
    if (entry.n === 1 && entry.count < 2 && entry.boosted === 0) continue;
    // Chọn cách viết xuất hiện nhiều nhất.
    let bestSurface = folded;
    let bestCount = 0;
    for (const [surface, count] of entry.surface) {
      if (count > bestCount) {
        bestCount = count;
        bestSurface = surface;
      }
    }
    // Viết hoa chữ đầu nếu là từ viết tắt / tên riêng.
    if (/^[A-ZĐ]{2,6}$/.test(bestSurface)) {
      // giữ nguyên
    } else if (hasVietnameseDiacritics(bestSurface) || lang === "vi") {
      bestSurface = bestSurface.toLocaleLowerCase("vi");
    }
    const lengthBonus = entry.n === 1 ? 0 : entry.n === 2 ? 1.1 : 1.25;
    const freqScore = Math.log2(entry.count + 1) * 1.2;
    const score = freqScore + entry.boosted * 1.15 + lengthBonus;
    raw.push({ term: bestSurface, folded, score, count: entry.count });
  }

  raw.sort((a, b) => b.score - a.score || b.term.length - a.term.length);

  // Loại từ khóa bị trùng lặp con (substring) với từ đã chọn.
  const chosen: Keyword[] = [];
  for (const kw of raw) {
    if (chosen.length >= limit) break;
    const isSub = chosen.some(
      (c) => c.folded.includes(kw.folded) || kw.folded.includes(c.folded),
    );
    if (isSub) continue;
    // Loại cụm quá dài / có vẻ là mảnh câu.
    if (kw.term.split(" ").length > 3) continue;
    chosen.push(kw);
  }
  return chosen;
}

/** Lấy danh từ khóa dạng chuỗi. */
export function keywordList(text: string, limit = 8, exclude: string[] = []): string[] {
  return extractKeywords(text, { limit, exclude }).map((k) => k.term);
}

export function titleFromFilename(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base) return "Tài liệu chưa đặt tên";
  return base
    .split(" ")
    .map((w, i) => (i === 0 || /^[a-zà-ỹ]/.test(w) ? capitalizeFirst(w) : w))
    .join(" ")
    .slice(0, 120);
}

export function isHeadingLike(line: string): boolean {
  const raw = line.trim();
  if (!raw || raw.length > 110) return false;
  if (/^#{1,6}\s+/.test(raw)) return true;
  if (/^(chương|bài|phần|mục|unit|chapter|lesson|section)\s+[\dIVXLC]+/iu.test(raw)) return true;
  if (/^(\d{1,2}(\.\d{1,2}){0,2})[.)]?\s+\p{Lu}/u.test(raw) && raw.length <= 95 && !/[.!?…]$/.test(raw)) return true;
  if (/^[IVXLC]{1,5}[.)]\s+\p{Lu}/u.test(raw)) return true;
  if (/^[A-ZÀ-ỸĐ0-9\s,:\-–—()/]{6,}$/u.test(raw) && raw.split(/\s+/).length <= 10) {
    return /[A-ZÀ-ỸĐ]{3,}/u.test(raw);
  }
  if (raw.length <= 72 && !/[.!?…,;:]$/.test(raw) && !/^[-–—•*]/.test(raw)) {
    const words = raw.split(/\s+/);
    const last = words[words.length - 1];
    // Dòng ngắn không có dấu kết câu, không phải mệnh đề dài.
    if (words.length <= 10 && !/[,;]$/.test(raw) && last && !/[,;]$/.test(last)) {
      const startsUpper = /^\p{Lu}/u.test(raw) || /^\d/.test(raw);
      const noVerb = !/\b(là|được|làm|cho|khi|nếu|vì|nên|sẽ|đã|có|gồm|giúp|tạo|diễn|thuộc)\b/i.test(raw);
      if (startsUpper && noVerb) return true;
    }
  }
  return false;
}

export function stripHeadingMarker(line: string): string {
  return line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^(chương|bài|phần|mục|unit|chapter|lesson|section)\s+/iu, (m) => {
      const lower = m.trim().toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1) + " ";
    })
    .replace(/^(\d{1,2}(\.\d{1,2}){0,2})[.)]?\s+/, "")
    .replace(/^[IVXLC]{1,5}[.)]\s+/, "")
    .replace(/^[-–—•●▪◦*]\s+/, "")
    .trim();
}
