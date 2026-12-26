/**
 * URL / nguồn giọng đọc dùng chung cho lớp học và trang Cài đặt.
 *
 * - Mặc định bản máy chủ: gọi `/api/tts` để máy chủ tổng hợp (Azure, Google Cloud,
 *   OpenAI, ElevenLabs, FPT.AI hoặc Google TTS dự phòng — có cache).
 * - Mặc định bản tĩnh (GitHub Pages / APK): phát trực tiếp audio Google Translate
 *   TTS từ trình duyệt. Google TTS giới hạn ~200 ký tự mỗi request nên câu dài
 *   được chia đoạn và lớp học phát nối tiếp từng đoạn. Trang đặt referrer
 *   "no-referrer" (xem layout.tsx) vì endpoint công khai trả 404 khi nhận Referer
 *   từ tên miền khác.
 * - Nếu người học cấu hình giọng AI nâng cao bằng khoá cá nhân trong Cài đặt,
 *   `resolveSpeech` gọi trực tiếp nhà cung cấp đó (OpenAI, ElevenLabs, Google
 *   Cloud, Azure) và trả về blob URL; lỗi sẽ tự quay về nguồn mặc định.
 */
import { IS_STATIC } from "./runtime";
import {
  isVoiceConfigActive,
  readVoiceConfig,
  synthesizeClientSpeech,
  VOICE_DEFAULTS,
} from "./voice-client";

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

/** Danh sách URL audio mặc định cho một câu giảng (đồng bộ, không gọi mạng). */
export function speechUrls(text: string, voice: "thay" | "co", lang: string): string[] {
  const safeLang = lang === "en" ? "en" : "vi";
  if (IS_STATIC) {
    return splitSpeechText(text).map((chunk) => staticChunkUrl(chunk, safeLang));
  }
  return [`/api/tts?text=${encodeURIComponent(text)}&voice=${voice}&lang=${safeLang}`];
}

/** URL audio đầu tiên của câu (tương thích mã cũ). */
export function speechUrl(text: string, voice: "thay" | "co", lang: string): string {
  return speechUrls(text, voice, lang)[0] ?? "";
}

export interface ResolvedSpeech {
  urls: string[];
  /** Tên nhà cung cấp thực tế (google, server, openai, elevenlabs, gcloud, azure). */
  provider: string;
  revoke: () => void;
  /** Có giá trị khi giọng nâng cao lỗi và đã quay về giọng mặc định. */
  fallbackReason?: string;
}

function speechErrorDetail(err: unknown): string {
  if (!(err instanceof Error) || !err.message) return "không phản hồi";
  const message = err.message.replace(/\s+/g, " ").trim();
  if (
    /HTTP \d+/.test(message) ||
    /^(ElevenLabs|OpenAI|Google Cloud|Azure|Khoá|Tài khoản|Gói Free)/.test(message)
  ) {
    return message.length > 220 ? `${message.slice(0, 217)}…` : message;
  }
  if (/abort|timeout/i.test(message)) return "quá thời gian chờ";
  return "không kết nối được";
}

/**
 * Lấy nguồn audio cho một câu: ưu tiên giọng AI nâng cao nếu người học đã cấu
 * hình khoá riêng; nếu lỗi hoặc chưa cấu hình thì dùng nguồn mặc định.
 */
export async function resolveSpeech(
  text: string,
  voice: "thay" | "co",
  lang: string,
): Promise<ResolvedSpeech> {
  const safeLang: "vi" | "en" = lang === "en" ? "en" : "vi";
  const config = readVoiceConfig();
  if (typeof window !== "undefined" && isVoiceConfigActive(config)) {
    try {
      const result = await synthesizeClientSpeech(text, voice, safeLang, config, splitSpeechText);
      return {
        urls: result.urls,
        provider: result.provider,
        revoke: result.revoke,
      };
    } catch (err) {
      const label = VOICE_DEFAULTS[config.provider as keyof typeof VOICE_DEFAULTS]?.label ?? "Giọng nâng cao";
      const detail = speechErrorDetail(err);
      const detailSentence = /[.!?…]$/.test(detail) ? detail : `${detail}.`;
      return {
        urls: speechUrls(text, voice, safeLang),
        provider: IS_STATIC ? "google" : "server",
        revoke: () => {},
        fallbackReason: `${label} tạm thời chưa đọc được: ${detailSentence} Em đã chuyển về giọng mặc định.`,
      };
    }
  }
  return {
    urls: speechUrls(text, voice, safeLang),
    provider: IS_STATIC ? "google" : "server",
    revoke: () => {},
  };
}
