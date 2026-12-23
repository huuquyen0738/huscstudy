/**
 * "Ý chính nhanh" — rút gọn tài liệu dài dòng thành vài ý đúng trọng tâm.
 *
 * Cách làm (chọn lọc trích xuất, không bịa nội dung mới):
 *  1. Tách tài liệu thành từng câu kèm số trang; bỏ bảng, tiêu đề rời, biểu mẫu, câu rác.
 *  2. Chấm điểm từng câu theo: khái niệm trọng tâm lặp lại nhiều trong tài liệu (tần suất thuật ngữ),
 *     dấu hiệu định nghĩa / vai trò / nguyên nhân – kết quả, vị trí đầu mục, liên quan tới tiêu đề mục,
 *     câu rõ ràng vừa sức; trừ điểm câu ví dụ, câu lan man quá dài, câu dẫn nhập sáo rỗng.
 *  3. Chọn các câu điểm cao nhất nhưng đa dạng (MMR: phạt câu trùng ý với câu đã chọn để không
 *     lặp lại cùng một nội dung nhiều lần), rồi xếp lại theo thứ tự xuất hiện trong tài liệu.
 *  4. Nén từng câu: bỏ cụm dẫn nhập, chú thích dài, cắt gọn ở ranh giới mệnh đề — vẫn giữ nguyên ý gốc.
 */
import {
  capitalizeFirst,
  cleanInlineText,
  isStopword,
  keyPointOf,
  splitSentences,
  stripListMarker,
  tokenize,
  wordCount,
} from "./text";
import type { DocumentBriefDTO, BriefPoint } from "./types";

interface ChunkLike {
  text: string;
  page: number;
}

interface Candidate {
  /** Thứ tự xuất hiện trong tài liệu. */
  index: number;
  /** Thứ tự đoạn (chunk) chứa câu. */
  chunk: number;
  page: number;
  sentence: string;
  point: string;
  tokens: Set<string>;
  score: number;
}

const MAX_POINTS_DEFAULT = 12;
const POINT_MAX_CHARS = 158;

/** Câu rác / hành chính / biểu mẫu không phải nội dung trọng tâm. */
const BOILERPLATE_RE =
  /^(?:biểu mẫu|mẫu\s*(?:số|in)?\s*\d*|mục lục|trang bìa|báo cáo\s+(?:thực tập|tổng kết|tuần|tháng)|tiểu luận|khóa luận|luận văn|đồ án|bài tập lớn|tài liệu tham khảo|danh mục tài liệu(?:\s+tham khảo)?|trường\s+(?:đại học|cao đẳng)|bộ giáo dục|sinh viên\s+(?:thực hiện|thực tập)|(?:giảng viên|giáo viên|người)\s+hướng dẫn|nhận xét của|điểm\s*:|lời cảm ơn|lời cam đoan|phụ lục|chữ ký|ký tên|ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm)(?![\p{L}])/iu;

/** Mở đầu sáo rỗng / dẫn nhập có thể bỏ đi mà không mất ý. */
const DISCOURSE_RE =
  /^(?:tuy nhiên|do đó|vì vậy|vì thế|cho nên|bởi vậy|chính vì vậy|ngoài ra|bên cạnh đó|đồng thời|hơn nữa|mặt khác|thứ nhất(?: là)?|thứ hai(?: là)?|thứ ba(?: là)?|đầu tiên|trước tiên|trước hết|cuối cùng|như vậy|tóm lại|nói tóm lại|nói cách khác|qua đó|thông qua đó|theo đó|từ đó(?: có thể thấy)?|như đã nói ở trên|như đã trình bày(?: ở trên)?|như chúng ta đã biết|như ta đã biết|chúng ta có thể thấy rằng|có thể thấy rằng|chúng ta thấy rằng|trong phần này|trong bài này|ở phần này|tiếp theo(?:,)? chúng ta|điều này có nghĩa là|điều đó cho thấy|qua đó cho thấy|qua đó có thể thấy)(?=\s|[,.;:!?]|$)/iu;

/** Dấu hiệu định nghĩa / khái niệm (xét trong phần đầu câu). */
const DEFINITION_RE =
  /(?:^|[\s(])(?:được\s+gọi\s+là|gọi\s+là|được\s+định\s+nghĩa\s+là|định\s+nghĩa\s+là|được\s+hiểu\s+là|khái\s+niệm|là|không\s+còn\s+đáp\s+ứng|không\s+điều\s+trị|dùng\s+để\s+điều\s+trị)(?![\p{L}])/iu;

/** Câu mở đầu bằng đại từ / từ nối quay lại câu trước — đứng một mình trong ý chính sẽ khó hiểu. */
const ANAPHORA_RE = /^(?:đây|điều\s+này|điều\s+đó|đó|chúng|nó|như\s+vậy|do\s+đó|vì\s+thế)(?=\s|,|$)/iu;

/** Dấu hiệu câu mang ý trọng tâm: vai trò, cấu tạo, quan hệ nhân quả, tổng kết. */
const CUE_RE =
  /(?:vai trò|chức năng|nhiệm vụ|bản chất|đặc điểm|đặc trưng|tính chất|nguyên nhân|kết quả|tác dụng|ý nghĩa|ứng dụng|phân loại|quá trình|nguyên lý|định luật|định lý|công thức|quy tắc|kết luận|cấu tạo|thành phần|bao gồm|gồm có|gồm|rộng hơn|hẹp hơn|đóng vai trò|ảnh hưởng|phụ thuộc|quan trọng|chủ yếu|bắt buộc|điều kiện|không còn đáp ứng|đáp ứng|điều trị|phòng ngừa|góp phần|dẫn đến|gây ra|gây nên|tác động|khuyến nghị|khuyến cáo|tránh|(?:is|are)\s+(?:defined\s+as|called|composed\s+of|made\s+up\s+of)|consists\s+of|includes|plays?\s+an?\s+important\s+role|because|therefore|in\s+conclusion|in\s+summary)(?![\p{L}])/iu;

/** Câu ví dụ / kể chuyện / dẫn dắt — thường dài dòng, không phải ý chính. */
const EXAMPLE_RE =
  /(?:ví dụ|chẳng hạn|minh hoạ|minh họa|thử tưởng tượng|hãy tưởng tượng|tưởng tượng|chúng ta có thể thấy|như chúng ta đã biết|như đã nói ở trên|ở phần trước|trong phần này|tiếp theo chúng ta|hãy cùng\s+(?:tìm hiểu|khám phá|đi)|để hiểu rõ hơn|nói cách khác|for example|for instance|e\.g\.|suppose|imagine(?![\p{L}])|let['’]?s\s+(?:look|see|explore))(?![\p{L}])/iu;

const META_OPENER_RE =
  /^(?:trong bài này|trong phần này|ở phần này|tiếp theo|qua đó|thông qua đó|như đã trình bày|như đã nói|mục tiêu của (?:bài|phần|chương)|nội dung của (?:bài|phần|chương)|bài (?:học|giảng) này)(?![\p{L}])/iu;

/** Câu dạng đề bài / bài tập / câu hỏi ôn tập — không phải ý giảng cốt lõi. */
const PROMPT_RE =
  /^(?:(?:câu|bài|đề|phần|chương)\s*(?:số\s*)?\d+\s*[:.)\-–]|(?:câu|bài)\s+(?:hỏi\s+)?(?:số\s*)?\d+\b|(?:em\s+|anh\s+|chị\s+)?hãy\s+(?:nêu|trình bày|phân tích|chứng minh|so sánh|lấy ví dụ|giải thích|tính|cho biết|xác định|thiết lập|vẽ|kể)|(?:thiết lập|xác định|tính toán|giải thích|chứng minh|so sánh|phân tích|trình bày|nêu khái niệm|cho biết)\b)/iu;

/** Câu mở đầu kiểu liệt kê dạng bài / ví dụ — ưu tiên thấp hơn lý thuyết cốt lõi. */
const EXERCISE_RE =
  /^(?:dạng\s+(?:thứ\s+)?(?:nhất|hai|ba|tư|\d+)|bài tập|ví dụ|đề bài|mục\s+\d|phần\s+[ivx\d]+\b)/iu;

/** Meta của bài giải / đáp án mẫu — không phải nội dung giảng cốt lõi. */
const ANSWER_META_RE =
  /^(?:giải thích|cách viết đúng|cách diễn đạt(?:\s+chính xác hơn)?|đây là cách viết(?:\s+phù hợp)?|câu hỏi đánh giá đề xuất|nhận xét|lưu ý khi viết|đoạn văn trên cho thấy)(?=\s*[:：,–-]|\s|$)/iu;

/** Nhãn meta có dấu hai chấm — chắc chắn là lời giải / phân tích của bài tập mẫu, không phải lý thuyết. */
const META_LABEL_RE =
  /^(?:giải thích|đường dẫn doi|lời giải|đáp án|cách viết đúng|cách diễn đạt(?:\s+chính xác hơn)?|đây là cách viết(?:\s+phù hợp)?|câu hỏi đánh giá đề xuất|nhận xét|phân tích lỗi|câu viết lại(?:\s+chính xác)?|câu dẫn(?: sai)? trong bài đọc)\s*[:：]/iu;

/** Từ nối / hư từ cho thấy câu còn tiếp tục ở dòng dưới (văn bản PDF bị xuống dòng). */
const CONTINUATION_WORDS = new Set(
  "và hoặc của là có trong với cho để mà khi do vì nên nhưng các những một cũng được bị từ đến tại ở ra vào lên xuống qua sang bằng theo về rằng nếu thì vẫn còn đã sẽ đang bởi tới như sự loại gồm bao giữa ngoài trên dưới trước sau cùng hay song tuy dù mỗi mọi nhiều ít này đó ấy nào gì ai sao thế nhằm rồi lại chưa không chẳng phải cần muốn biết thấy".split(
    " ",
  ),
);

/** Mục không chứa nội dung giảng: tài liệu tham khảo, danh sách bài tập. */
const SKIP_SECTION_RE =
  /^(?:tài\s+liệu\s+tham\s+khảo|references?|danh\s+mục\s+tài\s+liệu(?:\s+tham\s+khảo)?|câu\s+hỏi\s+(?:và|và\s+bài)\s+tập|câu\s+hỏi\s+ôn\s+tập|bài\s+tập(?:\s+(?:tự\s+luận|thực\s+hành|về\s+nhà))?|hệ\s+thống\s+bài\s+tập)(?=\s*[:：.]|\s*$)/iu;

/** Dòng tiêu đề mục có đánh số ("1 Vì sao...", "2.1. Khái niệm..."). */
const NUMBERED_HEADING_RE = /^(?:\d{1,2}(?:\.\d{1,2}){0,2}|[IVXLC]{1,5})[.)]?\s+\p{Lu}/u;

/** Dòng tiêu đề cấp phần / chương. */
const PART_HEADING_RE =
  /^(?:PHẦN|CHƯƠNG|BÀI|MỤC|PHỤ LỤC|UNIT|CHAPTER|PART)\s+[\dIVXLC A-Z]/iu;

/** Dòng bắt đầu một mục / gạch đầu dòng mới. */
const BULLET_RE = /^(?:[•●▪◦○■□◆◇➢➤→–—-]\s+|\*\s+|\d{1,2}[.)]\s+|[a-z][.)]\s+)/u;

function isShortTitleLine(text: string): boolean {
  const words = wordCount(text);
  return (
    words >= 2 &&
    words <= 10 &&
    /^\p{Lu}/u.test(text) &&
    !/[.!?…,;:–—]$/.test(text) &&
    !/^[•●▪◦○■□◆◇➢➤→\d]/.test(text)
  );
}

function extractBlocks(chunkText: string): { text: string; heading: boolean }[] {
  const rawLines = chunkText
    .replace(/\r/g, "\n")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const blocks: { text: string; heading: boolean }[] = [];
  let cur = "";
  let skipSection: "refs" | "questions" | null = null;

  const flush = () => {
    const text = cleanInlineText(cur).trim();
    if (text) {
      // Dòng ngắn không có dấu kết câu đứng ngay trước một tiêu đề khác thường là tiêu đề phụ.
      blocks.push({ text, heading: isShortTitleLine(text) });
    }
    cur = "";
  };

  for (const rawLine of rawLines) {
    const markdownHeading = /^#{1,6}\s+/.test(rawLine);
    const cleaned = cleanInlineText(stripListMarker(rawLine)).trim();
    if (!cleaned) continue;

    // Dòng bảng / hàng dữ liệu không phải văn xuôi → bỏ khỏi ý chính.
    if (cleaned.includes(" | ") || (cleaned.match(/\|/g)?.length ?? 0) >= 2) {
      flush();
      continue;
    }
    // Dòng danh mục tài liệu tham khảo ([1] Tác giả...) → bỏ.
    if (/^\[\d+\]/.test(rawLine.trim())) {
      flush();
      continue;
    }

    const wc = wordCount(cleaned);
    const endsSentence = /[.!?…]["”')\]]?\s*$/.test(cleaned);
    const letters = cleaned.replace(/[^\p{L}]/gu, "");
    const allCaps = letters.length >= 8 && letters === letters.toUpperCase() && wc <= 14;
    const numberedHeading =
      NUMBERED_HEADING_RE.test(cleaned) &&
      cleaned.length <= 100 &&
      wc <= 16 &&
      !/[.!?…]$/.test(cleaned);
    const partHeading =
      PART_HEADING_RE.test(cleaned) && cleaned.length <= 100 && !/[.!?…]$/.test(cleaned);
    const skipMatch = SKIP_SECTION_RE.exec(cleaned);
    const isHeading =
      markdownHeading || numberedHeading || partHeading || (allCaps && !endsSentence) || Boolean(skipMatch);

    if (isHeading) {
      flush();
      if (skipMatch) {
        skipSection = /tài\s+liệu|reference|danh\s+mục/iu.test(skipMatch[0]) ? "refs" : "questions";
        continue;
      }
      if (skipSection) skipSection = null;
      blocks.push({ text: cleaned.replace(/:\s*$/, ""), heading: true });
      continue;
    }

    if (skipSection) continue;

    const startsNewItem = BULLET_RE.test(rawLine) || /^[•●▪◦○■□◆◇➢➤→]/.test(cleaned);
    const startsLower = /^[\p{Ll},;:)\]”"']/u.test(cleaned);
    const startsUpper = /^[\p{Lu}\p{N}"“'(\[]/u.test(cleaned);

    if (!cur) {
      cur = cleaned;
      continue;
    }

    // Dòng gạch đầu dòng / mục mới: tách đoạn.
    if (startsNewItem) {
      flush();
      cur = cleaned;
      continue;
    }

    // Dòng xuống hàng giữa câu (PDF / cột hẹp): nối lại thành một đoạn hoàn chỉnh.
    if (startsLower) {
      cur += " " + cleaned;
      continue;
    }

    const prevEnded = /[.!?…]["”')\]]?\s*$/.test(cur);
    const prevLast = (cur.match(/[\p{L}\p{N}]+$/u) ?? [""])[0].toLowerCase();
    const prevOpen = /[,;:–—(\[“"']\s*$/.test(cur) || CONTINUATION_WORDS.has(prevLast);

    if (!prevEnded && prevOpen) {
      cur += " " + cleaned;
      continue;
    }

    if (!prevEnded && startsUpper && isShortTitleLine(cur)) {
      // Dòng ngắn đứng riêng kiểu tiêu đề mục, dòng dưới mở đầu câu mới.
      blocks.push({ text: cur, heading: true });
      cur = cleaned;
      continue;
    }

    flush();
    cur = cleaned;
  }
  flush();
  return blocks;
}

/** Bỏ trích dẫn dạng [1], [2, 3] và khoảng trắng thừa trước dấu câu. */
function cleanBriefSentence(text: string): string {
  return cleanInlineText(
    text
      .replace(/\s*\[\d+(?:\s*[,;–-]\s*\d+)*\]/g, "")
      .replace(/\s*\((?:nguồn|source|trích|dẫn theo)[^)]*\)/giu, ""),
  )
    .replace(/\s+([,.;:!?…%])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenSet(text: string, lang: "vi" | "en"): Set<string> {
  const out = new Set<string>();
  for (const w of tokenize(text)) {
    if (w.length < 2) continue;
    if (/^\d+$/.test(w)) continue;
    if (isStopword(w, lang)) continue;
    out.add(w);
  }
  return out;
}

function detectLang(text: string): "vi" | "en" {
  // Nhận diện đơn giản: nhiều ký tự đặc trưng tiếng Việt hoặc mật độ từ tiếng Việt cao.
  const sample = text.slice(0, 4000).toLowerCase();
  const viChars = (
    sample.match(/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/g) ?? []
  ).length;
  if (viChars >= 12) return "vi";
  const en = (sample.match(/\b(the|and|of|to|in|is|are|for|with|that|this|from|by|as|be)\b/g) ?? []).length;
  const vi = (sample.match(/\b(và|của|là|trong|được|cho|với|các|những|một|không|người|khi)\b/g) ?? []).length;
  return en > vi * 1.6 && viChars < 4 ? "en" : "vi";
}

function stripDiscourse(input: string): string {
  let s = input.trim();
  for (let i = 0; i < 4; i++) {
    const next = s
      .replace(DISCOURSE_RE, "")
      .replace(/^[\s,;:\-–—]+/, "")
      .trim();
    if (next === s || next.length < 14) break;
    s = next;
  }
  return s;
}

function cleanParentheticals(text: string): string {
  // Bỏ chú thích trong ngoặc quá dài (thường là giải thích lê thê), giữ chú thích ngắn.
  return text.replace(/\s*\(([^()]{26,})\)/g, (match, inner: string) => {
    const words = inner.trim().split(/\s+/).length;
    return words >= 5 ? "" : match;
  });
}

/** Nén một câu dài thành một ý ngắn gọn, giữ nguyên nội dung cốt lõi. */
function compressToPoint(sentence: string): string {
  let s = cleanParentheticals(stripDiscourse(sentence))
    .replace(/^[”’"»]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > POINT_MAX_CHARS) {
    // Bỏ đoạn liệt kê ví dụ dài nằm giữa câu để giữ lại vế chính (vế "là ..." / kết luận) phía sau.
    const trimmed = s.replace(
      /,\s*(?:như|chẳng hạn như|ví dụ như|cụ thể như)\s+[^;.]+?(?=,\s*(?:là|gồm|bao gồm|được|góp phần|giúp|dẫn đến|nên|có|trong đó)(?![\p{L}]))/giu,
      "",
    );
    if (trimmed.length > 24) s = trimmed.replace(/,\s+(là\s+)/giu, " $1");
  }
  const point = keyPointOf(s, POINT_MAX_CHARS);
  return capitalizeFirst(point.normalize("NFC"));
}

function isJunkSentence(s: string): boolean {
  if (s.length < 26) return true;
  const wc = wordCount(s);
  if (wc < 6) return true;
  if (/^[\p{Ll},;:)\]”"']/u.test(s)) return true;
  if (s.includes(" | ") || (s.match(/\|/g)?.length ?? 0) >= 2) return true;
  if (/https?:\/\/|www\.|@[\w.-]+\.\w+/i.test(s)) return true;
  if ((s.match(/\d/g)?.length ?? 0) / s.length > 0.34) return true;
  if (BOILERPLATE_RE.test(s)) return true;
  if (META_OPENER_RE.test(s) && wc < 10) return true;
  if (ANSWER_META_RE.test(s) && wc < 12) return true;
  const letters = s.replace(/[^\p{L}]/gu, "");
  if (letters.length > 14 && letters === letters.toUpperCase() && wc < 16) return true;
  if (/^(?:…|\.{3,}|-{3,}|_{2,}|={2,})/.test(s)) return true;
  if (/^(?:giải thích|đáp án|lời giải|kết luận của bài|nhận xét)\s*[:：]/iu.test(s) && wc < 10) {
    return true;
  }
  return false;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) {
    if (b.has(t)) inter++;
  }
  return inter / (a.size + b.size - inter);
}

function normalizePointKey(point: string): string {
  return point
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function emptyBrief(): DocumentBriefDTO {
  return {
    points: [],
    stats: { sourceWords: 0, sourceSentences: 0, summaryWords: 0, reductionPercent: 0 },
  };
}

/**
 * Rút gọn danh sách đoạn văn (mỗi đoạn kèm số trang) thành các ý chính đúng trọng tâm.
 * Kết quả luôn là câu trích từ tài liệu gốc (đã nén gọn), không thêm nội dung ngoài tài liệu.
 */
export function buildDocumentBrief(
  chunks: ChunkLike[],
  options: { maxPoints?: number } = {},
): DocumentBriefDTO {
  const maxPoints = Math.max(3, Math.min(24, options.maxPoints ?? MAX_POINTS_DEFAULT));
  const usableChunks = chunks.filter((c) => typeof c.text === "string" && c.text.trim().length > 0);
  if (usableChunks.length === 0) return emptyBrief();

  const fullText = usableChunks.map((c) => c.text).join("\n");
  const lang = detectLang(fullText);
  const sourceWords = wordCount(fullText);

  /* ── 1. Tách câu, bỏ rác, ghi nhớ ngữ cảnh tiêu đề mục ── */
  interface RawCandidate {
    index: number;
    chunk: number;
    page: number;
    sentence: string;
    point: string;
    tokens: Set<string>;
    firstInChunk: boolean;
    headingFresh: number;
    headingShared: number;
    summaryFresh: number;
  }
  const raw: RawCandidate[] = [];
  let order = 0;
  const SUMMARY_HEADING_RE = /^(?:câu\s*\d+[.:]\s*)?(?:tóm tắt|summary|tổng quan|khái quát)\b/iu;

  for (let ci = 0; ci < usableChunks.length; ci++) {
    const chunk = usableChunks[ci];
    const page = Number.isFinite(chunk.page) && chunk.page > 0 ? Math.floor(chunk.page) : 1;
    const blocks = extractBlocks(chunk.text);
    let headingTokens = new Set<string>();
    let headingFresh = 0;
    let summaryFresh = 0;
    let firstInChunk = true;

    for (const block of blocks) {
      if (block.heading) {
        const heading = stripListMarker(block.text);
        headingTokens = tokenSet(heading, lang);
        headingFresh = 2;
        summaryFresh = SUMMARY_HEADING_RE.test(heading) ? 8 : 0;
        continue;
      }

      for (const part of splitSentences(block.text)) {
        order++;
        const sentence = cleanBriefSentence(part);
        if (!sentence || isJunkSentence(sentence)) continue;

        const stripped = stripDiscourse(sentence);
        const tokens = tokenSet(stripped, lang);
        if (tokens.size < 2) continue;
        let shared = 0;
        for (const t of tokens) {
          if (headingTokens.has(t)) shared++;
        }
        raw.push({
          index: order,
          chunk: ci,
          page,
          sentence,
          point: compressToPoint(sentence),
          tokens,
          firstInChunk,
          headingFresh,
          headingShared: Math.min(3, shared),
          summaryFresh,
        });
        firstInChunk = false;
        headingFresh = Math.max(0, headingFresh - 1);
        summaryFresh = Math.max(0, summaryFresh - 1);
      }
    }
  }

  if (raw.length === 0) {
    return {
      points: [],
      stats: { sourceWords, sourceSentences: 0, summaryWords: 0, reductionPercent: 0 },
    };
  }
  if (raw.length === 1) {
    const only = raw[0];
    const summaryWords = wordCount(only.point);
    return {
      points: [{ text: only.point, page: only.page }],
      stats: {
        sourceWords,
        sourceSentences: 1,
        summaryWords,
        reductionPercent: Math.max(0, Math.min(99, Math.round((1 - summaryWords / Math.max(1, sourceWords)) * 100))),
      },
    };
  }

  /* ── 2. Trọng số thuật ngữ trọng tâm (tần suất xuất hiện trong bao nhiêu câu) ── */
  const df = new Map<string, number>();
  for (const c of raw) {
    for (const t of c.tokens) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const n = raw.length;
  const termWeight = (t: string): number => {
    const d = df.get(t) ?? 0;
    if (d === 0) return 0;
    return Math.log(1 + d) * (0.55 + 0.45 * Math.log(1 + n / d));
  };
  const kwRaw = raw.map((c) => {
    let sum = 0;
    for (const t of c.tokens) sum += termWeight(t);
    return sum / Math.sqrt(c.tokens.size);
  });
  const maxKw = Math.max(...kwRaw, 0.0001);

  /* ── 3. Chấm điểm từng câu ── */
  const candidates: Candidate[] = raw.map((c, i) => {
    const core = stripDiscourse(c.sentence);
    const wc = wordCount(core);
    const kw = kwRaw[i] / maxKw;
    let score = 0.58 * kw + 0.05;

    // Định nghĩa / khái niệm (chỉ xét trong phần đầu câu để tránh chữ "là" ở giữa câu).
    const headForDefinition = core.split(/\s+/).slice(0, 12).join(" ");
    if (DEFINITION_RE.test(headForDefinition)) score += 0.28;
    if (CUE_RE.test(core)) score += 0.14;

    // Vị trí & ngữ cảnh tiêu đề mục; ưu tiên đoạn "Tóm tắt" vì đó là ý cốt lõi tác giả đã chốt.
    if (c.firstInChunk) score += 0.07;
    if (c.headingFresh > 0) score += 0.06 * c.headingFresh;
    if (c.headingShared > 0) score += 0.035 * c.headingShared;
    if (c.summaryFresh > 0) score += 0.17;

    // Câu rõ ràng, vừa sức đọc.
    if (wc >= 11 && wc <= 30) score += 0.06;
    if (!/[()]/.test(core)) score += 0.025;

    // Trừ điểm câu dài dòng, ví dụ, dẫn nhập sáo rỗng.
    if (EXAMPLE_RE.test(core)) score *= 0.3;
    if (META_OPENER_RE.test(core)) score *= 0.68;
    if (ANSWER_META_RE.test(core)) score *= 0.22;
    if (META_LABEL_RE.test(core)) score *= 0.12;
    if (ANAPHORA_RE.test(core)) score *= 0.66;
    if (EXERCISE_RE.test(core)) score *= 0.62;
    // Câu hỏi / đề bài ôn tập: không phải nội dung giảng.
    if (PROMPT_RE.test(core)) score *= 0.38;
    if (/\?$/.test(core)) score *= 0.45;
    // Dòng bị cắt giữa chừng do trích xuất PDF: cuối câu là hư từ nối hoặc thiếu dấu kết câu.
    const tailWords = core.split(/\s+/).slice(-2);
    const lastWord = tailWords[tailWords.length - 1] ?? "";
    if (isStopword(lastWord, lang) || /^[,;:–—-]$/.test(lastWord)) score *= 0.35;
    else if (!/[.!?…:;”"’')\]]$/.test(core)) score *= 0.74;
    // Văn bản PDF bị băm chữ thành từng mảnh 1 ký tự ("vect ơ cư ờ ng") → khó đọc, không chọn.
    const wordParts = core.split(/\s+/);
    const tiny = wordParts.filter((w) => w.length <= 1).length;
    if (wordParts.length >= 8 && tiny / wordParts.length > 0.16) score *= 0.3;
    if (/[“"«][^”"»]*$/.test(core)) score *= 0.6;
    if (wc > 48) score *= 0.66;
    else if (wc > 38) score *= 0.82;
    else if (wc < 9) score *= 0.78;
    const commas = (core.match(/,/g) ?? []).length;
    if (commas >= 8) score *= 0.82;
    if (wc > 26 && commas >= 5) score *= 0.9;
    // Câu chỉ toàn ký hiệu/công thức rời rạc.
    if ((core.match(/[=+\-−×÷/^]/g)?.length ?? 0) >= 5 && wc < 14) score *= 0.7;

    return {
      index: c.index,
      chunk: c.chunk,
      page: c.page,
      sentence: c.sentence,
      point: c.point,
      tokens: c.tokens,
      score,
    };
  });

  /* ── 4. Chọn lọc đa dạng (MMR) ── */
  const desired = Math.max(
    3,
    Math.min(maxPoints, raw.length, Math.ceil(2 + Math.sqrt(sourceWords) / 6.2)),
  );
  const poolSize = Math.min(candidates.length, Math.max(desired * 10, 40));
  const pool = [...candidates].sort((a, b) => b.score - a.score).slice(0, poolSize);
  const topScore = pool[0]?.score ?? 1;
  const remaining = [...pool];
  const selected: Candidate[] = [];

  while (selected.length < desired && remaining.length > 0) {
    let bestIdx = 0;
    let bestVal = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const c = remaining[i];
      const rel = c.score / topScore;
      let maxSim = 0;
      for (const sel of selected) {
        const sim = jaccard(c.tokens, sel.tokens);
        if (sim > maxSim) maxSim = sim;
      }
      // Ưu tiên điểm cao; chỉ phạt nhẹ khi thật sự trùng ý với câu đã chọn (câu cùng chủ đề vẫn cần giữ).
      const val = 0.9 * rel - 0.12 * Math.max(0, maxSim - 0.22);
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    }
    const pick = remaining.splice(bestIdx, 1)[0];
    const rel = pick.score / topScore;
    if (selected.length >= 3 && rel < 0.24) break;
    if (selected.length >= 1 && rel < 0.14) break;
    const duplicate = selected.some(
      (sel) =>
        jaccard(pick.tokens, sel.tokens) > 0.62 ||
        normalizePointKey(pick.point) === normalizePointKey(sel.point),
    );
    if (duplicate) continue;
    selected.push(pick);
  }

  // Xếp lại theo đúng thứ tự xuất hiện trong tài liệu để dễ đọc.
  selected.sort((a, b) => a.index - b.index);

  /* ── 5. Chốt danh sách ý chính, lọc trùng lần cuối ── */
  const points: BriefPoint[] = [];
  const seen = new Set<string>();
  for (const c of selected) {
    const key = normalizePointKey(c.point);
    if (!key || seen.has(key) || wordCount(c.point) < 4) continue;
    seen.add(key);
    points.push({ text: c.point, page: c.page });
  }

  const summaryWords = points.reduce((sum, p) => sum + wordCount(p.text), 0);
  const reductionPercent = Math.max(
    0,
    Math.min(99, Math.round((1 - summaryWords / Math.max(1, sourceWords)) * 100)),
  );

  return {
    points,
    stats: {
      sourceWords,
      sourceSentences: raw.length,
      summaryWords,
      reductionPercent,
    },
  };
}

export function emptyDocumentBrief(): DocumentBriefDTO {
  return emptyBrief();
}
