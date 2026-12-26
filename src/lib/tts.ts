import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { getTtsCacheDir } from "./db";

const execFileAsync = promisify(execFile);

export type VoiceId = "thay" | "co";

export type ServerTtsProvider =
  | "azure"
  | "googlecloud"
  | "openai"
  | "elevenlabs"
  | "fpt"
  | "google";

const PROVIDER_ORDER: readonly ServerTtsProvider[] = [
  "azure",
  "googlecloud",
  "openai",
  "elevenlabs",
  "fpt",
  "google",
];

/** Giọng mặc định từng nhà cung cấp (có thể ghi đè bằng TTS_VOICE_THAY / TTS_VOICE_CO). */
const PROVIDER_DEFAULTS: Record<
  Exclude<ServerTtsProvider, "google">,
  { thay: string; co: string }
> = {
  azure: { thay: "vi-VN-NamMinhNeural", co: "vi-VN-HoaiMyNeural" },
  googlecloud: { thay: "vi-VN-Neural2-D", co: "vi-VN-Neural2-A" },
  openai: { thay: "onyx", co: "nova" },
  elevenlabs: { thay: "JBFqnCBsd6RMkjVDRZzb", co: "EXAVITQu4vr4xnSDxMaL" },
  fpt: { thay: "leminh", co: "banmai" },
};

/** Hạ tông giọng Google TTS (giọng nữ) để nghe trầm ấm như thầy giáo. */
const THAY_PITCH = 0.84;

const globalTts = globalThis as unknown as {
  __huscFfmpegOk?: boolean;
  __huscFfmpegProbed?: boolean;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function hasFfmpeg(): Promise<boolean> {
  if (globalTts.__huscFfmpegProbed) return Boolean(globalTts.__huscFfmpegOk);
  globalTts.__huscFfmpegProbed = true;
  try {
    await execFileAsync("ffmpeg", ["-version"], { timeout: 5000, windowsHide: true });
    globalTts.__huscFfmpegOk = true;
  } catch {
    globalTts.__huscFfmpegOk = false;
  }
  return Boolean(globalTts.__huscFfmpegOk);
}

/** Chia văn bản dài thành từng đoạn ≤ maxLen ký tự (giới hạn của Google Translate TTS). */
export function splitForTts(text: string, maxLen = 170): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const sentences = clean.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/gu) ?? [clean];
  const out: string[] = [];
  let current = "";
  const flush = () => {
    if (current.trim()) out.push(current.trim());
    current = "";
  };
  for (const raw of sentences) {
    let piece = raw.trim();
    if (!piece) continue;
    if ((current + " " + piece).trim().length <= maxLen) {
      current = (current + " " + piece).trim();
      continue;
    }
    flush();
    while (piece.length > maxLen) {
      let cut = piece.lastIndexOf(" ", maxLen);
      if (cut < maxLen * 0.5) cut = maxLen;
      const head = piece.slice(0, cut).trim();
      if (head) out.push(head);
      piece = piece.slice(cut).trim();
    }
    current = piece;
  }
  flush();
  return out;
}

async function fetchGoogleChunk(text: string, lang: string): Promise<Buffer> {
  const tl = lang === "en" ? "en" : "vi";
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${tl}&client=gtx&ttsspeed=1`;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
          Referer: "https://translate.google.com/",
          Accept: "*/*",
        },
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Google TTS HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length < 512) throw new Error("Google TTS trả về audio rỗng");
      return buffer;
    } catch (err) {
      lastError = err;
      if (attempt === 0) await sleep(350);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Google TTS thất bại");
}

async function synthesizeGoogle(text: string, lang: string): Promise<Buffer> {
  const chunks = splitForTts(text, 170);
  if (chunks.length === 0) throw new Error("Văn bản rỗng");
  const parts: Buffer[] = [];
  for (const chunk of chunks) {
    parts.push(await fetchGoogleChunk(chunk, lang));
  }
  return parts.length === 1 ? parts[0] : Buffer.concat(parts);
}

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

interface ProviderConfig {
  key: string;
  region?: string;
  model?: string;
}

function providerConfig(provider: Exclude<ServerTtsProvider, "google">): ProviderConfig | null {
  switch (provider) {
    case "azure": {
      const key = env("AZURE_SPEECH_KEY") || env("TTS_AZURE_KEY");
      const region = env("AZURE_SPEECH_REGION") || env("TTS_AZURE_REGION") || "southeastasia";
      return key ? { key, region, model: env("TTS_AZURE_MODEL") || "" } : null;
    }
    case "googlecloud": {
      const key = env("GOOGLE_TTS_API_KEY") || env("TTS_GOOGLE_API_KEY");
      return key ? { key, model: env("TTS_GOOGLE_MODEL") || "" } : null;
    }
    case "openai": {
      const key = env("TTS_OPENAI_API_KEY") || env("OPENAI_API_KEY");
      return key ? { key, model: env("TTS_OPENAI_MODEL") || "gpt-4o-mini-tts" } : null;
    }
    case "elevenlabs": {
      const key = env("ELEVENLABS_API_KEY") || env("TTS_ELEVENLABS_KEY");
      return key ? { key, model: env("ELEVENLABS_MODEL") || "eleven_multilingual_v2" } : null;
    }
    case "fpt": {
      const key = env("FPT_API_KEY") || env("TTS_FPT_KEY");
      return key ? { key, model: env("FPT_TTS_MODEL") || "leminh" } : null;
    }
  }
}

function voiceNameFor(provider: Exclude<ServerTtsProvider, "google">, voice: VoiceId, lang: string): string {
  const override = env(voice === "co" ? "TTS_VOICE_CO" : "TTS_VOICE_THAY");
  if (override) return override;
  if (provider === "azure" || provider === "googlecloud") {
    if (lang === "en") {
      if (provider === "azure") return voice === "co" ? "en-US-JennyNeural" : "en-US-GuyNeural";
      return voice === "co" ? "en-US-Neural2-F" : "en-US-Neural2-D";
    }
  }
  return PROVIDER_DEFAULTS[provider][voice];
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function synthesizeAzure(
  text: string,
  voiceName: string,
  lang: string,
  key: string,
  region: string,
): Promise<Buffer> {
  const langTag = lang === "en" ? "en-US" : "vi-VN";
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${langTag}"><voice name="${escapeXml(voiceName)}"><prosody rate="0%">${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
      "User-Agent": "EduFlow",
    },
    body: ssml,
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Azure TTS HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 512) throw new Error("Azure TTS trả về audio rỗng");
  return buffer;
}

async function synthesizeGoogleCloud(
  text: string,
  voiceName: string,
  lang: string,
  key: string,
): Promise<Buffer> {
  const languageCode = lang === "en" ? "en-US" : "vi-VN";
  const res = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
    },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode, name: voiceName },
      audioConfig: { audioEncoding: "MP3", speakingRate: 1.0 },
    }),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Cloud TTS HTTP ${res.status}`);
  const data = (await res.json()) as { audioContent?: string };
  if (!data.audioContent) throw new Error("Google Cloud TTS không trả về audio");
  const buffer = Buffer.from(data.audioContent, "base64");
  if (buffer.length < 512) throw new Error("Google Cloud TTS trả về audio rỗng");
  return buffer;
}

async function synthesizeOpenAI(
  text: string,
  voiceName: string,
  model: string,
  key: string,
): Promise<Buffer> {
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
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
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 512) throw new Error("OpenAI TTS trả về audio rỗng");
  return buffer;
}

async function synthesizeElevenLabs(
  text: string,
  voiceName: string,
  model: string,
  key: string,
): Promise<Buffer> {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceName)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, model_id: model }),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs TTS HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 512) throw new Error("ElevenLabs TTS trả về audio rỗng");
  return buffer;
}

/** FPT.AI trả URL audio bất đồng bộ; chờ tối đa vài giây rồi tải MP3 về. */
async function synthesizeFpt(
  text: string,
  voiceName: string,
  lang: string,
  key: string,
): Promise<Buffer> {
  const endpoint = env("FPT_TTS_ENDPOINT") || "https://api.fpt.ai/hmi/tts/v5";
  const speed = env("FPT_TTS_SPEED") || "0";
  const created = await fetch(endpoint, {
    method: "POST",
    headers: {
      "api-key": key,
      "Content-Type": "application/x-www-form-urlencoded",
      speed,
      voice: voiceName,
      format: "mp3",
    },
    body: text,
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!created.ok) throw new Error(`FPT.AI TTS HTTP ${created.status}`);
  const payload = (await created.json()) as { async?: string; message?: string };
  if (payload.message && payload.message !== "success" && !payload.async) {
    throw new Error(`FPT.AI TTS: ${payload.message}`);
  }
  if (!payload.async) throw new Error("FPT.AI TTS không trả về URL audio");

  if (lang === "en") {
    // Giọng FPT.AI chủ yếu tiếng Việt; tiếng Anh để lớp dự phòng xử lý.
    throw new Error("FPT.AI không hỗ trợ tiếng Anh");
  }

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    if (attempt > 0) await sleep(400 + attempt * 150);
    try {
      const audioRes = await fetch(payload.async, {
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      if (!audioRes.ok) {
        lastErr = new Error(`FPT.AI audio HTTP ${audioRes.status}`);
        continue;
      }
      const buffer = Buffer.from(await audioRes.arrayBuffer());
      if (buffer.length < 512) {
        lastErr = new Error("FPT.AI audio rỗng");
        continue;
      }
      return buffer;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("FPT.AI TTS chưa sẵn sàng");
}

/** Hạ tông giọng bằng ffmpeg rubberband; nếu máy không có ffmpeg thì trả lại audio gốc. */
async function pitchShift(mp3: Buffer, pitch: number): Promise<Buffer> {
  if (Math.abs(pitch - 1) < 0.01) return mp3;
  if (!(await hasFfmpeg())) return mp3;
  const dir = getTtsCacheDir();
  const token = `${process.pid}_${Date.now().toString(36)}_${randomBytes(4).toString("hex")}`;
  const inputPath = path.join(dir, `tmp_${token}.mp3`);
  const outputPath = path.join(dir, `tmp_${token}.out.mp3`);
  try {
    fs.writeFileSync(inputPath, mp3);
    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        inputPath,
        "-af",
        `rubberband=pitch=${pitch}`,
        "-c:a",
        "libmp3lame",
        "-b:a",
        "64k",
        outputPath,
      ],
      { timeout: 25_000, windowsHide: true },
    );
    const out = fs.readFileSync(outputPath);
    return out.length > 512 ? out : mp3;
  } catch {
    return mp3;
  } finally {
    try {
      fs.rmSync(inputPath, { force: true });
      fs.rmSync(outputPath, { force: true });
    } catch {
      /* bỏ qua */
    }
  }
}

export interface TtsResult {
  buffer: Buffer;
  contentType: "audio/mpeg";
  provider: ServerTtsProvider;
  voice: string;
  cached: boolean;
  /** Có giá trị khi nhà cung cấp ưu tiên lỗi và đã chuyển sang nhà cung cấp khác. */
  fallbackFrom?: ServerTtsProvider;
}

function providerOrder(): ServerTtsProvider[] {
  const forced = env("TTS_PROVIDER").toLowerCase();
  if (forced === "google" || forced === "off" || forced === "google-translate") return ["google"];
  if (PROVIDER_ORDER.includes(forced as ServerTtsProvider)) {
    const first = forced as ServerTtsProvider;
    if (first === "google") return ["google"];
    return [first, ...PROVIDER_ORDER.filter((p) => p !== first && p !== "google"), "google"];
  }
  // auto: ưu tiên các nhà cung cấp đã cấu hình theo thứ tự, cuối cùng là Google.
  const configured = PROVIDER_ORDER.filter(
    (p) => p === "google" || providerConfig(p) !== null,
  );
  return configured;
}

async function callProvider(
  provider: ServerTtsProvider,
  text: string,
  voice: VoiceId,
  lang: string,
): Promise<{ audio: Buffer; voiceName: string }> {
  if (provider === "google") {
    return { audio: await synthesizeGoogle(text, lang), voiceName: "google" };
  }
  const config = providerConfig(provider);
  if (!config) throw new Error(`Chưa cấu hình ${provider}`);
  const voiceName = voiceNameFor(provider, voice, lang);
  switch (provider) {
    case "azure":
      return {
        audio: await synthesizeAzure(
          text,
          voiceName,
          lang,
          config.key,
          config.region || "southeastasia",
        ),
        voiceName,
      };
    case "googlecloud":
      return {
        audio: await synthesizeGoogleCloud(text, voiceName, lang, config.key),
        voiceName,
      };
    case "openai":
      return {
        audio: await synthesizeOpenAI(
          text,
          voiceName,
          config.model || "gpt-4o-mini-tts",
          config.key,
        ),
        voiceName,
      };
    case "elevenlabs":
      return {
        audio: await synthesizeElevenLabs(
          text,
          voiceName,
          config.model || "eleven_multilingual_v2",
          config.key,
        ),
        voiceName,
      };
    case "fpt":
      return {
        audio: await synthesizeFpt(text, voiceName, lang, config.key),
        voiceName,
      };
  }
}

/**
 * Tổng hợp giọng đọc cho một câu giảng và lưu cache theo (nhà cung cấp, giọng,
 * ngôn ngữ, text). Thứ tự ưu tiên: nhà cung cấp neural đã cấu hình (Azure,
 * Google Cloud, OpenAI, ElevenLabs, FPT.AI) → Google Translate TTS dự phòng.
 * `TTS_PROVIDER` có thể ép chọn một nhà cung cấp hoặc `google`.
 */
export async function synthesizeSpeech(args: {
  text: string;
  voice: VoiceId;
  lang?: string;
}): Promise<TtsResult> {
  const lang = args.lang === "en" ? "en" : "vi";
  const clean = args.text.replace(/\s+/g, " ").trim().slice(0, 1200);
  if (!clean) throw new Error("Văn bản rỗng");

  const order = providerOrder();
  const cacheDir = getTtsCacheDir();

  let lastError: unknown = null;
  let skipped: ServerTtsProvider | undefined;

  for (const provider of order) {
    if (provider !== "google" && providerConfig(provider) === null) continue;
    const voiceName =
      provider === "google" ? "google" : voiceNameFor(provider, args.voice, lang);
    const pitch = provider === "google" && args.voice === "thay" && lang === "vi" ? THAY_PITCH : 1;
    const key = createHash("sha1")
      .update([provider, voiceName, args.voice, lang, String(pitch), clean].join("|"))
      .digest("hex");
    const cachePath = path.join(cacheDir, `${key}.mp3`);

    if (fs.existsSync(cachePath)) {
      try {
        const cached = fs.readFileSync(cachePath);
        if (cached.length > 512) {
          return {
            buffer: cached,
            contentType: "audio/mpeg",
            provider,
            voice: voiceName,
            cached: true,
            ...(skipped ? { fallbackFrom: skipped } : {}),
          };
        }
      } catch {
        /* đọc cache lỗi → tạo lại */
      }
    }

    try {
      const { audio } = await callProvider(provider, clean, args.voice, lang);
      const finalAudio = await pitchShift(audio, pitch);
      try {
        const tmp = path.join(
          cacheDir,
          `${key}.${process.pid}.${randomBytes(3).toString("hex")}.tmp`,
        );
        fs.writeFileSync(tmp, finalAudio);
        fs.renameSync(tmp, cachePath);
      } catch {
        try {
          fs.writeFileSync(cachePath, finalAudio);
        } catch {
          /* không ghi được cache cũng không sao */
        }
      }
      return {
        buffer: finalAudio,
        contentType: "audio/mpeg",
        provider,
        voice: voiceName,
        cached: false,
        ...(skipped ? { fallbackFrom: skipped } : {}),
      };
    } catch (err) {
      lastError = err;
      if (provider !== "google") skipped = provider;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Không có nhà cung cấp giọng đọc khả dụng");
}
