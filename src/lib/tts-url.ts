/**
 * URL giọng đọc dùng chung cho lớp học và trang Cài đặt.
 *
 * - Bản máy chủ: gọi `/api/tts` để máy chủ tổng hợp (Google TTS, hạ tông, cache).
 * - Bản tĩnh (GitHub Pages / APK): phát trực tiếp audio Google Translate TTS từ trình duyệt.
 *   Nếu mạng không tải được audio, lớp học sẽ tự chuyển sang giọng đọc sẵn có của máy.
 */
import { IS_STATIC } from "./runtime";

export function speechUrl(text: string, voice: "thay" | "co", lang: string): string {
  const safeLang = lang === "en" ? "en" : "vi";
  if (IS_STATIC) {
    const clean = text.replace(/\s+/g, " ").trim();
    let clipped = clean;
    if (clean.length > 190) {
      const cut = clean.slice(0, 190);
      const lastSpace = cut.lastIndexOf(" ");
      clipped = lastSpace > 120 ? cut.slice(0, lastSpace) : cut;
    }
    return `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${safeLang}&q=${encodeURIComponent(clipped)}&total=1&idx=0&textlen=${clipped.length}`;
  }
  return `/api/tts?text=${encodeURIComponent(text)}&voice=${voice}&lang=${safeLang}`;
}
