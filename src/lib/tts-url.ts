/**
 * URL giọng đọc dùng chung cho lớp học và trang Cài đặt.
 *
 * - Bản máy chủ: gọi `/api/tts` để máy chủ tổng hợp (Google TTS, hạ tông, cache).
 * - Bản tĩnh (GitHub Pages / APK): phát trực tiếp audio Google Translate TTS từ trình duyệt.
 *   Google TTS giới hạn ~200 ký tự mỗi request nên câu dài được chia đoạn tại khoảng trắng
 *   và lớp học phát nối tiếp từng đoạn. Trang đặt referrer "no-referrer" (xem layout.tsx)
 *   vì endpoint công khai trả 404 khi nhận Referer từ tên miền khác.
 *   Nếu mạng không tải được audio, lớp học sẽ tự chuyển sang giọng đọc sẵn có của máy.
 */
import { IS_STATIC } from "./runtime";

const STATIC_TTS_MAX = 180;

/** Chia văn bản thành các đoạn ≤ max ký tự, ưu tiên cắt ở khoảng trắng / dấu câu. */
export function splitSpeechText(text: string, max = STATIC_TTS_MAX): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const chunks: string[] = [];
  let rest = clean;
  while (rest.length > max) {
    const windowText = rest.slice(0, max + 1);
    let cut = Math.max(
      windowText.lastIndexOf(". "),
      windowText.lastIndexOf("! "),
      windowText.lastIndexOf("? "),
      windowText.lastIndexOf(", "),
      windowText.lastIndexOf("; "),
      windowText.lastIndexOf(": "),
    );
    if (cut >= Math.floor(max * 0.5)) {
      cut += 1;
    } else {
      cut = rest.lastIndexOf(" ", max);
    }
    if (cut < Math.floor(max * 0.5)) cut = max;
    const piece = rest.slice(0, cut).trim();
    if (piece) chunks.push(piece);
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function staticChunkUrl(chunk: string, safeLang: "vi" | "en"): string {
  return (
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&ttsspeed=1&tl=${safeLang}` +
    `&q=${encodeURIComponent(chunk)}&total=1&idx=0&textlen=${chunk.length}`
  );
}

/** Danh sách URL audio cho một câu giảng (bản tĩnh có thể gồm nhiều đoạn nối tiếp). */
export function speechUrls(text: string, voice: "thay" | "co", lang: string): string[] {
  const safeLang = lang === "en" ? "en" : "vi";
  if (IS_STATIC) {
    return splitSpeechText(text).map((chunk) => staticChunkUrl(chunk, safeLang));
  }
  return [`/api/tts?text=${encodeURIComponent(text)}&voice=${voice}&lang=${safeLang}`];
}

/** URL audio đầu tiên của câu (dùng cho nghe thử ngắn ở Cài đặt). */
export function speechUrl(text: string, voice: "thay" | "co", lang: string): string {
  return speechUrls(text, voice, lang)[0] ?? "";
}
