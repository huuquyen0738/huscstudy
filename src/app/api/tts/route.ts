import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireProfile } from "@/lib/route-helpers";
import { synthesizeSpeech, type VoiceId } from "@/lib/tts";

export const dynamic = "force-dynamic";

/** Tổng hợp giọng đọc cho một câu giảng (có cache trên đĩa). */
export async function GET(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const text = (searchParams.get("text") ?? "").trim();
  const voice: VoiceId = searchParams.get("voice") === "co" ? "co" : "thay";
  const lang = searchParams.get("lang") === "en" ? "en" : "vi";

  if (!text) return jsonError(400, "EMPTY_TEXT", "Thiếu nội dung cần đọc.");
  if (text.length > 1500) return jsonError(413, "TEXT_TOO_LONG", "Câu giảng quá dài để đọc.");

  try {
    const result = await synthesizeSpeech({ text, voice, lang });
    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(result.buffer.length),
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-TTS-Provider": result.provider,
        "X-TTS-Voice": encodeURIComponent(result.voice),
        "X-TTS-Cache": result.cached ? "hit" : "miss",
        ...(result.fallbackFrom ? { "X-TTS-Fallback-From": result.fallbackFrom } : {}),
      },
    });
  } catch {
    return jsonError(
      503,
      "TTS_UNAVAILABLE",
      "Giọng đọc máy chủ tạm thời không khả dụng. EduFlow sẽ chuyển sang giọng đọc dự phòng.",
    );
  }
}
