import { readEnv, IS_STATIC } from "./runtime";

/**
 * Lớp gọi AI tuỳ chọn cho HuscStudy.
 *
 * - Ưu tiên nhà cung cấp người dùng cấu hình qua biến môi trường (OpenAI-compatible, Gemini, Ollama…).
 * - Nếu chưa cấu hình gì, dùng endpoint miễn phí không cần khoá của Pollinations
 *   (giới hạn tần suất thấp — khi bận sẽ tự động trả lỗi để phần gọi quay về bộ xử lý cục bộ).
 * - Đặt `AI_PROVIDER=off` để tắt hoàn toàn AI.
 *
 * Không bao giờ ném lỗi ra ngoài: mọi thất bại trả về `{ ok: false }` để caller dự phòng.
 */

export interface AiChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiChatOptions {
  messages: AiChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface AiChatSuccess {
  ok: true;
  text: string;
  provider: string;
  model: string;
}

export interface AiChatFailure {
  ok: false;
  reason: string;
  provider?: string;
  model?: string;
}

export type AiChatResult = AiChatSuccess | AiChatFailure;

interface AiConfig {
  kind: "openai" | "gemini";
  provider: string;
  endpoint: string;
  model: string;
  apiKey: string;
  keyless: boolean;
  extraHeaders?: Record<string, string>;
}

interface AiGlobalStore {
  __huscAiCooldownUntil?: number;
}

const aiStore = globalThis as unknown as AiGlobalStore;

function env(name: string): string {
  return readEnv(name);
}

function joinChatEndpoint(base: string): string {
  const trimmed = base.replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

function openAiConfig(
  provider: string,
  baseUrl: string,
  model: string,
  apiKey: string,
  keyless = false,
  extraHeaders?: Record<string, string>,
): AiConfig {
  return {
    kind: "openai",
    provider,
    endpoint: joinChatEndpoint(env("AI_BASE_URL") || baseUrl),
    model: env("AI_MODEL") || model,
    apiKey,
    keyless,
    extraHeaders,
  };
}

function geminiConfig(apiKey: string): AiConfig {
  const model = env("AI_MODEL") || "gemini-2.5-flash";
  const base = (env("AI_BASE_URL") || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
  const endpoint = /:generateContent$/i.test(base)
    ? base
    : `${base}/models/${encodeURIComponent(model)}:generateContent`;
  return {
    kind: "gemini",
    provider: "gemini",
    endpoint,
    model,
    apiKey,
    keyless: false,
  };
}

function pollinationsKeyless(): AiConfig {
  return {
    kind: "openai",
    provider: "pollinations",
    endpoint: joinChatEndpoint(env("AI_BASE_URL") || "https://text.pollinations.ai/openai"),
    model: env("AI_MODEL") || "openai-fast",
    apiKey: "",
    keyless: true,
  };
}

function resolveConfig(): AiConfig | null {
  const explicit = env("AI_PROVIDER").toLowerCase() || "auto";
  const genericKey = env("AI_API_KEY");
  const pollinationsKey = env("POLLINATIONS_API_KEY");
  const geminiKey = genericKey || env("GEMINI_API_KEY") || env("GOOGLE_API_KEY") || env("GOOGLE_GENERATIVE_AI_API_KEY");

  if (explicit === "off" || explicit === "none" || explicit === "disabled" || explicit === "false") {
    return null;
  }

  if (explicit === "gemini") {
    return geminiKey ? geminiConfig(geminiKey) : null;
  }
  if (explicit === "pollinations" || explicit === "pollinations-keyless") {
    if (explicit === "pollinations-keyless") return pollinationsKeyless();
    if (pollinationsKey || genericKey) {
      return openAiConfig(
        "pollinations",
        "https://gen.pollinations.ai/v1",
        "openai-fast",
        pollinationsKey || genericKey,
      );
    }
    return pollinationsKeyless();
  }
  if (explicit === "ollama" || explicit === "local") {
    const base = env("OLLAMA_BASE_URL") || env("AI_BASE_URL") || "http://localhost:11434/v1";
    return openAiConfig("ollama", base, "qwen2.5:7b", genericKey || "ollama");
  }
  if (explicit === "openai") {
    const key = genericKey || env("OPENAI_API_KEY");
    return key ? openAiConfig("openai", "https://api.openai.com/v1", "gpt-4o-mini", key) : null;
  }
  if (explicit === "openrouter") {
    const key = genericKey || env("OPENROUTER_API_KEY");
    return key
      ? openAiConfig("openrouter", "https://openrouter.ai/api/v1", "openai/gpt-4o-mini", key, false, {
          "HTTP-Referer": env("NEXT_PUBLIC_APP_URL") || "http://localhost:3000",
          "X-Title": "HuscStudy",
        })
      : null;
  }
  if (explicit === "groq") {
    const key = genericKey || env("GROQ_API_KEY");
    return key ? openAiConfig("groq", "https://api.groq.com/openai/v1", "llama-3.3-70b-versatile", key) : null;
  }
  if (explicit === "deepseek") {
    const key = genericKey || env("DEEPSEEK_API_KEY");
    return key ? openAiConfig("deepseek", "https://api.deepseek.com/v1", "deepseek-chat", key) : null;
  }
  if (explicit !== "auto") {
    // Provider khác: coi như OpenAI-compatible, cần AI_API_KEY + AI_BASE_URL (nếu có).
    if (!genericKey) return null;
    return openAiConfig(explicit, env("AI_BASE_URL") || "https://api.openai.com/v1", "gpt-4o-mini", genericKey);
  }

  // ── auto: ưu tiên khoá đã cấu hình, cuối cùng mới dùng endpoint miễn phí không khoá ──
  if (genericKey) {
    return openAiConfig("openai-compatible", env("AI_BASE_URL") || "https://api.openai.com/v1", "gpt-4o-mini", genericKey);
  }
  if (env("GEMINI_API_KEY") || env("GOOGLE_API_KEY") || env("GOOGLE_GENERATIVE_AI_API_KEY")) {
    return geminiConfig(env("GEMINI_API_KEY") || env("GOOGLE_API_KEY") || env("GOOGLE_GENERATIVE_AI_API_KEY"));
  }
  if (env("OPENAI_API_KEY")) {
    return openAiConfig("openai", "https://api.openai.com/v1", "gpt-4o-mini", env("OPENAI_API_KEY"));
  }
  if (env("OPENROUTER_API_KEY")) {
    return openAiConfig("openrouter", "https://openrouter.ai/api/v1", "openai/gpt-4o-mini", env("OPENROUTER_API_KEY"), false, {
      "HTTP-Referer": env("NEXT_PUBLIC_APP_URL") || "http://localhost:3000",
      "X-Title": "HuscStudy",
    });
  }
  if (env("GROQ_API_KEY")) {
    return openAiConfig("groq", "https://api.groq.com/openai/v1", "llama-3.3-70b-versatile", env("GROQ_API_KEY"));
  }
  if (env("DEEPSEEK_API_KEY")) {
    return openAiConfig("deepseek", "https://api.deepseek.com/v1", "deepseek-chat", env("DEEPSEEK_API_KEY"));
  }
  if (pollinationsKey) {
    return openAiConfig("pollinations", "https://gen.pollinations.ai/v1", "openai-fast", pollinationsKey);
  }
  return pollinationsKeyless();
}

function timeoutFromEnv(): number {
  const n = Number(env("AI_TIMEOUT_MS"));
  if (Number.isFinite(n) && n >= 5000) return Math.min(n, 120000);
  // Bản tĩnh gọi AI trực tiếp từ trình duyệt: chờ ngắn hơn để kịp chuyển sang trích xuất cục bộ.
  return IS_STATIC ? 12000 : 30000;
}

/** Thời gian chờ tối đa cho một lượt gọi AI (ms). */
export function aiTimeoutMs(fallback = 30000): number {
  const n = Number(env("AI_TIMEOUT_MS"));
  if (Number.isFinite(n) && n >= 5000) return Math.min(n, 120000);
  return fallback ?? timeoutFromEnv();
}

/** Nhà cung cấp AI đang dùng (để hiển thị/gỡ lỗi), hoặc `null` nếu tắt. */
export function getAiProviderInfo(): { provider: string; model: string; keyless: boolean } | null {
  const config = resolveConfig();
  if (!config) return null;
  return { provider: config.provider, model: config.model, keyless: config.keyless };
}

function extractOpenAiText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return "";
  const first = choices[0] as { message?: { content?: unknown }; text?: unknown };
  const content = first?.message?.content ?? first?.text;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (!part || typeof part !== "object") return "";
        const p = part as { text?: unknown };
        return typeof p.text === "string" ? p.text : "";
      })
      .join("");
  }
  return "";
}

function extractGeminiText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const candidates = (data as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return "";
  const first = candidates[0] as { content?: { parts?: unknown } };
  const parts = first?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map((part) => {
      if (!part || typeof part !== "object") return "";
      const p = part as { text?: unknown; thought?: unknown };
      return p.thought === true || typeof p.text !== "string" ? "" : p.text;
    })
    .join("");
}

function parseRetryAfterSeconds(res: Response, bodyText: string): number {
  const header = res.headers.get("retry-after");
  if (header) {
    const n = Number(header);
    if (Number.isFinite(n) && n > 0) return n;
    const date = Date.parse(header);
    if (Number.isFinite(date)) return Math.max(1, Math.ceil((date - Date.now()) / 1000));
  }
  const match = bodyText.match(/retry\s+after\s+(\d+)\s*(?:s|giây)/i);
  if (match) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 45;
}

/**
 * Gửi hội thoại tới nhà cung cấp AI đang cấu hình. Trả về văn bản thuần hoặc lỗi gọn gàng.
 * Không ném lỗi; không log khoá bí mật.
 */
export async function aiChat(options: AiChatOptions): Promise<AiChatResult> {
  const config = resolveConfig();
  if (!config) return { ok: false, reason: "disabled" };

  if (config.keyless) {
    const until = aiStore.__huscAiCooldownUntil ?? 0;
    if (Date.now() < until) {
      return { ok: false, reason: "cooldown", provider: config.provider, model: config.model };
    }
  }

  const timeoutMs = options.timeoutMs ?? timeoutFromEnv();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    let body: string;

    if (config.kind === "gemini") {
      headers["x-goog-api-key"] = config.apiKey;
      const system = options.messages
        .filter((m) => m.role === "system")
        .map((m) => m.content)
        .join("\n\n");
      const turns = options.messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }));
      body = JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: turns,
        generationConfig: {
          temperature: options.temperature ?? 0.25,
          maxOutputTokens: options.maxTokens ?? 1200,
        },
      });
    } else {
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
      if (config.extraHeaders) Object.assign(headers, config.extraHeaders);
      body = JSON.stringify({
        model: config.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.25,
        max_tokens: options.maxTokens ?? 1200,
        ...(config.provider === "pollinations" ? { referrer: "huscstudy" } : {}),
      });
    }

    const res = await fetch(config.endpoint, {
      method: "POST",
      headers,
      body,
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      if (config.keyless) {
        // Endpoint miễn phí không khoá hay bị giới hạn tần suất / chặn theo vùng:
        // tạm nghỉ để các lượt sau quay về bộ xử lý cục bộ ngay thay vì chờ mạng.
        const rateLimited =
          res.status === 402 || res.status === 429 || /free[_ ]limit|rate\s*limit/i.test(errorText);
        const waitSec = rateLimited
          ? Math.min(300, Math.max(5, parseRetryAfterSeconds(res, errorText) + 1))
          : res.status >= 500
            ? 120
            : 30;
        aiStore.__huscAiCooldownUntil = Date.now() + waitSec * 1000;
      }
      return {
        ok: false,
        reason: `http_${res.status}`,
        provider: config.provider,
        model: config.model,
      };
    }

    const data: unknown = await res.json().catch(() => null);
    const text = (config.kind === "gemini" ? extractGeminiText(data) : extractOpenAiText(data)).trim();
    if (!text) {
      return { ok: false, reason: "empty_response", provider: config.provider, model: config.model };
    }
    return { ok: true, text, provider: config.provider, model: config.model };
  } catch (err) {
    if (config.keyless) {
      aiStore.__huscAiCooldownUntil = Date.now() + 60_000;
    }
    const name = err instanceof Error ? err.name : "";
    return {
      ok: false,
      reason: name === "AbortError" || name === "TimeoutError" ? "timeout" : "network",
      provider: config.provider,
      model: config.model,
    };
  } finally {
    clearTimeout(timer);
  }
}
