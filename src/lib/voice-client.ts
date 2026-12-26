/**
 * Cấu hình giọng đọc AI tự nhiên gọi trực tiếp từ trình duyệt (không qua máy chủ).
 *
 * Dùng cho bản tĩnh GitHub Pages / APK và cả bản máy chủ khi người học muốn tự
 * cắm khoá riêng. Khoá chỉ nằm trong localStorage của thiết bị, không gửi tới
 * máy chủ EduFlow. Nếu nhà cung cấp lỗi / bị chặn mạng, lớp học tự quay về
 * giọng mặc định (Google TTS / giọng trình duyệt).
 */

export type ClientVoiceProvider = "auto" | "openai" | "elevenlabs" | "gcloud" | "azure";

export interface VoiceConfig {
  provider: ClientVoiceProvider;
  apiKey: string;
  region: string;
  model: string;
  voiceThay: string;
  voiceCo: string;
}

export const VOICE_CONFIG_KEY = "eduflow-voice-ai";

export const DEFAULT_VOICE_CONFIG: VoiceConfig = {
  provider: "auto",
  apiKey: "",
  region: "",
  model: "",
  voiceThay: "",
  voiceCo: "",
};

const PROVIDERS: readonly ClientVoiceProvider[] = ["auto", "openai", "elevenlabs", "gcloud", "azure"];

function trimStr(value: unknown, max = 400): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function readVoiceConfig(): VoiceConfig {
  if (typeof window === "undefined") return DEFAULT_VOICE_CONFIG;
  try {
    const raw = window.localStorage.getItem(VOICE_CONFIG_KEY);
    if (!raw) return DEFAULT_VOICE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<VoiceConfig> | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_VOICE_CONFIG;
    const provider = PROVIDERS.includes(parsed.provider as ClientVoiceProvider)
      ? (parsed.provider as ClientVoiceProvider)
      : "auto";
    return {
      provider,
      apiKey: trimStr(parsed.apiKey),
      region: trimStr(parsed.region, 60),
      model: trimStr(parsed.model, 120),
      voiceThay: trimStr(parsed.voiceThay, 120),
      voiceCo: trimStr(parsed.voiceCo, 120),
    };
  } catch {
    return DEFAULT_VOICE_CONFIG;
  }
}

export function saveVoiceConfig(config: VoiceConfig): void {
  try {
    window.localStorage.setItem(VOICE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    /* trình duyệt chặn lưu trữ */
  }
}

export function clearVoiceConfig(): void {
  try {
    window.localStorage.removeItem(VOICE_CONFIG_KEY);
  } catch {
    /* bỏ qua */
  }
}

export function isVoiceConfigActive(config: VoiceConfig): boolean {
  return config.provider !== "auto" && config.apiKey.trim().length > 0;
}

/** Mặc định từng nhà cung cấp (có thể ghi đè trong Cài đặt). */
export const VOICE_DEFAULTS: Record<
  Exclude<ClientVoiceProvider, "auto">,
  { label: string; thay: string; co: string; model: string; region: string }
> = {
  openai: {
    label: "OpenAI",
    thay: "onyx",
    co: "nova",
    model: "gpt-4o-mini-tts",
    region: "",
  },
  elevenlabs: {
    label: "ElevenLabs",
    thay: "JBFqnCBsd6RMkjVDRZzb",
    co: "EXAVITQu4vr4xnSDxMaL",
    model: "eleven_multilingual_v2",
    region: "",
  },
  gcloud: {
    label: "Google Cloud TTS",
    thay: "vi-VN-Neural2-D",
    co: "vi-VN-Neural2-A",
    model: "",
    region: "",
  },
  azure: {
    label: "Azure Speech",
    thay: "vi-VN-NamMinhNeural",
    co: "vi-VN-HoaiMyNeural",
    model: "",
    region: "southeastasia",
  },
};

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

interface SynthRequest {
  text: string;
  voice: "thay" | "co";
  lang: "vi" | "en";
  config: VoiceConfig;
}

/** Gọi nhà cung cấp đã chọn cho một đoạn văn bản ngắn, trả về audio MP3. */
async function fetchProviderChunk({ text, voice, lang, config }: SynthRequest): Promise<ArrayBuffer> {
  const provider = config.provider;
  if (provider === "auto") throw new Error("Chưa chọn nhà cung cấp giọng nói");
  const defaults = VOICE_DEFAULTS[provider];
  const defaultVoice = voice === "co" ? defaults.co : defaults.thay;
  const voiceName = (voice === "co" ? config.voiceCo : config.voiceThay) || defaultVoice;
  const model = config.model || defaults.model;

  if (provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice: voiceName,
        input: text,
        response_format: "mp3",
        ...(model.startsWith("gpt-4o")
          ? {
              instructions:
                "Đọc bằng tiếng Việt rõ ràng, ấm áp, tự nhiên như một giáo viên đang giảng bài cho học sinh.",
            }
          : {}),
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}`);
    return res.arrayBuffer();
  }

  if (provider === "elevenlabs") {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceName)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": config.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text, model_id: model }),
        signal: AbortSignal.timeout(25_000),
      },
    );
    if (!res.ok) throw new Error(`ElevenLabs TTS HTTP ${res.status}`);
    return res.arrayBuffer();
  }

  if (provider === "gcloud") {
    const languageCode = lang === "en" ? "en-US" : "vi-VN";
    const autoName =
      lang === "en"
        ? voice === "co"
          ? "en-US-Neural2-F"
          : "en-US-Neural2-D"
        : defaultVoice;
    const res = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode, name: (voice === "co" ? config.voiceCo : config.voiceThay) || autoName },
        audioConfig: { audioEncoding: "MP3", speakingRate: 1.0 },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(`Google Cloud TTS HTTP ${res.status}`);
    const data = (await res.json()) as { audioContent?: string };
    if (!data.audioContent) throw new Error("Google Cloud TTS không trả về audio");
    return base64ToArrayBuffer(data.audioContent);
  }

  // Azure Speech
  const region = (config.region || defaults.region || "southeastasia").replace(/[^a-z0-9-]/gi, "");
  const langTag = lang === "en" ? "en-US" : "vi-VN";
  const autoName =
    lang === "en"
      ? voice === "co"
        ? "en-US-JennyNeural"
        : "en-US-GuyNeural"
      : defaultVoice;
  const name = (voice === "co" ? config.voiceCo : config.voiceThay) || autoName;
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${langTag}"><voice name="${escapeXml(name)}"><prosody rate="0%">${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": config.apiKey,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
    },
    body: ssml,
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Azure TTS HTTP ${res.status}`);
  return res.arrayBuffer();
}

function chunkLimit(provider: Exclude<ClientVoiceProvider, "auto">): number {
  switch (provider) {
    case "openai":
      return 900;
    case "elevenlabs":
      return 1200;
    case "gcloud":
    case "azure":
    default:
      return 1200;
  }
}

export interface ClientSpeechResult {
  urls: string[];
  provider: ClientVoiceProvider;
  revoke: () => void;
}

/**
 * Tổng hợp giọng bằng khoá cá nhân ngay trong trình duyệt. Văn bản dài được chia
 * đoạn nhỏ rồi phát nối tiếp; trả về các blob URL và hàm revoke để giải phóng.
 */
export async function synthesizeClientSpeech(
  text: string,
  voice: "thay" | "co",
  lang: "vi" | "en",
  config: VoiceConfig,
  split: (text: string, max: number) => string[],
): Promise<ClientSpeechResult> {
  if (!isVoiceConfigActive(config)) throw new Error("Chưa cấu hình giọng nói nâng cao");
  const provider = config.provider as Exclude<ClientVoiceProvider, "auto">;
  const chunks = split(text, chunkLimit(provider));
  if (chunks.length === 0) throw new Error("Văn bản rỗng");

  const buffers = await Promise.all(
    chunks.map((chunk) => fetchProviderChunk({ text: chunk, voice, lang, config })),
  );

  const urls: string[] = [];
  for (const buffer of buffers) {
    if (buffer.byteLength < 256) throw new Error("Audio trả về không hợp lệ");
    urls.push(URL.createObjectURL(new Blob([buffer], { type: "audio/mpeg" })));
  }
  const revoke = () => {
    for (const url of urls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* bỏ qua */
      }
    }
  };
  return { urls, provider, revoke };
}
