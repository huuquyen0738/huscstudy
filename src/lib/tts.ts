import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { getTtsCacheDir } from "./db";

const execFileAsync = promisify(execFile);

export type VoiceId = "thay" | "co";

const AZURE_VOICES: Record<VoiceId, string> = {
  thay: "vi-VN-NamMinhNeural",
  co: "vi-VN-HoaiMyNeural",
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
  const sentences = clean.match(/[^.!?…]+[.!?…]+["”’)\]]*|[^.!?…]+$/gu) ?? [clean];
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

function azureConfigured(): { key: string; region: string } | null {
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  return key && region ? { key, region } : null;
}

async function synthesizeAzure(text: string, voice: VoiceId, lang: string, key: string, region: string): Promise<Buffer> {
  const escapeXml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const langTag = lang === "en" ? "en-US" : "vi-VN";
  const voiceName = AZURE_VOICES[voice];
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${langTag}"><voice name="${voiceName}"><prosody rate="0%">${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(`https://${region}.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "HuscStudy",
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
  provider: "azure" | "google";
  cached: boolean;
}

/**
 * Tổng hợp giọng đọc cho một câu giảng và lưu cache theo (nhà cung cấp, giọng, ngôn ngữ, text).
 * Ưu tiên Azure Speech nếu có cấu hình; nếu không dùng Google Translate TTS dự phòng.
 */
export async function synthesizeSpeech(args: {
  text: string;
  voice: VoiceId;
  lang?: string;
}): Promise<TtsResult> {
  const lang = args.lang === "en" ? "en" : "vi";
  const clean = args.text.replace(/\s+/g, " ").trim().slice(0, 1200);
  if (!clean) throw new Error("Văn bản rỗng");

  const azure = azureConfigured();
  const preferred: "azure" | "google" = azure ? "azure" : "google";
  const pitch =
    preferred === "google" && args.voice === "thay" && lang === "vi" ? THAY_PITCH : 1;

  const key = createHash("sha1")
    .update([preferred, args.voice, lang, String(pitch), clean].join("|"))
    .digest("hex");
  const cacheDir = getTtsCacheDir();
  const cachePath = path.join(cacheDir, `${key}.mp3`);
  if (fs.existsSync(cachePath)) {
    try {
      const cached = fs.readFileSync(cachePath);
      if (cached.length > 512) {
        return { buffer: cached, contentType: "audio/mpeg", provider: preferred, cached: true };
      }
    } catch {
      /* đọc cache lỗi -> tạo lại */
    }
  }

  let provider: "azure" | "google" = preferred;
  let audio: Buffer;
  if (preferred === "azure" && azure) {
    try {
      audio = await synthesizeAzure(clean, args.voice, lang, azure.key, azure.region);
    } catch {
      provider = "google";
      audio = await synthesizeGoogle(clean, lang);
    }
  } else {
    audio = await synthesizeGoogle(clean, lang);
  }

  // Nếu Azure lỗi và phải dùng Google cho giọng thầy thì vẫn hạ tông.
  const actualPitch = provider === "google" && args.voice === "thay" && lang === "vi" ? THAY_PITCH : 1;
  audio = await pitchShift(audio, actualPitch);

  try {
    const tmp = path.join(cacheDir, `${key}.${process.pid}.${randomBytes(3).toString("hex")}.tmp`);
    fs.writeFileSync(tmp, audio);
    fs.renameSync(tmp, cachePath);
  } catch {
    try {
      fs.writeFileSync(cachePath, audio);
    } catch {
      /* không ghi được cache cũng không sao */
    }
  }
  return { buffer: audio, contentType: "audio/mpeg", provider, cached: false };
}
