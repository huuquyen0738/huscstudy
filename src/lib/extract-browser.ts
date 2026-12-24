/**
 * Trích xuất văn bản phía trình duyệt (bản tĩnh GitHub Pages / APK).
 * Cùng định dạng hỗ trợ và cùng quy tắc lỗi với `extract.ts` phía máy chủ,
 * nhưng chỉ dùng API trình duyệt: Uint8Array, TextDecoder, JSZip và pdf.js.
 */
import JSZip from "jszip";
import { BASE_PATH, readEnv } from "./runtime";
import type { FileType, Language } from "./types";
import { detectLanguage } from "./text";

export interface BrowserExtractedPage {
  page: number;
  text: string;
}

export interface BrowserExtractionResult {
  pages: BrowserExtractedPage[];
  pageCount: number;
  language: Language;
  charCount: number;
}

export type BrowserExtractErrorCode =
  | "PASSWORD_PROTECTED"
  | "NO_TEXT"
  | "TOO_MANY_PAGES"
  | "INVALID_FILE"
  | "EXTRACTION_FAILED"
  | "EMPTY_FILE";

export class BrowserExtractionError extends Error {
  code: BrowserExtractErrorCode;
  constructor(code: BrowserExtractErrorCode, message: string) {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
  }
}

const MAX_PDF_PAGES = Number(readEnv("MAX_PDF_PAGES") || 150);

function normalizeExtracted(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join("\n")
    .trim();
}

function finish(pages: BrowserExtractedPage[], fallbackTitleHint = ""): BrowserExtractionResult {
  const cleaned = pages
    .map((p) => ({ page: p.page, text: normalizeExtracted(p.text) }))
    .filter((p) => p.text.length > 0);
  const charCount = cleaned.reduce((sum, p) => sum + p.text.replace(/\s/g, "").length, 0);
  if (charCount < 25) {
    throw new BrowserExtractionError(
      "NO_TEXT",
      "Không đọc được chữ trong tài liệu. Có thể đây là bản scan hoặc ảnh chụp — bản này chưa hỗ trợ OCR.",
    );
  }
  const fullText = cleaned.map((p) => p.text).join("\n") + " " + fallbackTitleHint;
  const pageCount = pages.length ? Math.max(...pages.map((p) => p.page)) : cleaned.length;
  return {
    pages: cleaned,
    pageCount,
    language: detectLanguage(fullText),
    charCount,
  };
}

async function extractPdf(bytes: Uint8Array): Promise<BrowserExtractionResult> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
    pdfjs.GlobalWorkerOptions.workerSrc = `${origin}${BASE_PATH}/pdf.worker.min.mjs`;
  }
  type PdfDoc = Awaited<Awaited<ReturnType<typeof pdfjs.getDocument>>["promise"]>;
  let doc: PdfDoc;
  let loadingTask: ReturnType<typeof pdfjs.getDocument> | null = null;
  try {
    const copied = new Uint8Array(bytes.byteLength);
    copied.set(bytes);
    loadingTask = pdfjs.getDocument({
      data: copied,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });
    doc = await loadingTask.promise;
  } catch (err: unknown) {
    const e = err as { name?: string; code?: number; message?: string };
    const message = e?.message ?? "";
    if (e?.name === "PasswordException" || e?.code === 1 || /password/i.test(message)) {
      throw new BrowserExtractionError(
        "PASSWORD_PROTECTED",
        "Tài liệu PDF này được đặt mật khẩu. Em hãy bỏ mật khẩu rồi tải lên lại nhé.",
      );
    }
    throw new BrowserExtractionError(
      "INVALID_FILE",
      "Không mở được file PDF này. File có thể bị hỏng hoặc không đúng định dạng.",
    );
  }

  try {
    if (doc.numPages > MAX_PDF_PAGES) {
      throw new BrowserExtractionError(
        "TOO_MANY_PAGES",
        `Tài liệu có ${doc.numPages} trang, vượt quá giới hạn ${MAX_PDF_PAGES} trang mỗi tài liệu. Em hãy tách bớt rồi tải lên nhé.`,
      );
    }
    const pages: BrowserExtractedPage[] = [];
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      let text = "";
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const str = item.str;
        const transform = "transform" in item ? (item.transform as number[]) : null;
        const y = transform ? Math.round(transform[5] * 2) / 2 : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2.5 && !text.endsWith("\n")) {
          text += "\n";
        }
        text += str;
        if (item.hasEOL) {
          text += "\n";
          lastY = null;
        } else {
          if (str && !/\s$/.test(str)) text += " ";
          lastY = y;
        }
      }
      pages.push({ page: pageNum, text });
      page.cleanup();
    }
    return finish(pages);
  } catch (err) {
    if (err instanceof BrowserExtractionError) throw err;
    throw new BrowserExtractionError(
      "EXTRACTION_FAILED",
      "Có lỗi khi đọc nội dung file PDF. Em hãy thử lại hoặc dùng file khác nhé.",
    );
  } finally {
    if (loadingTask) await loadingTask.destroy().catch(() => undefined);
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

async function extractDocx(bytes: Uint8Array): Promise<BrowserExtractionResult> {
  let xml: string;
  try {
    const zip = await JSZip.loadAsync(bytes);
    const file = zip.file("word/document.xml");
    if (!file) {
      throw new BrowserExtractionError("INVALID_FILE", "File Word không đúng định dạng (.docx).");
    }
    xml = await file.async("string");
  } catch (err) {
    if (err instanceof BrowserExtractionError) throw err;
    throw new BrowserExtractionError(
      "INVALID_FILE",
      "Không mở được file Word này. File có thể bị hỏng hoặc là định dạng .doc cũ.",
    );
  }

  const pages: BrowserExtractedPage[] = [{ page: 1, text: "" }];
  const getCurrent = () => pages[pages.length - 1];
  const pushLine = (line: string) => {
    const current = getCurrent();
    current.text += (current.text ? "\n" : "") + line;
  };

  const appendParagraph = (p: string) => {
    const styleMatch = /<w:pStyle\b[^>]*w:val="([^"]+)"/.exec(p);
    const style = styleMatch?.[1] ?? "";
    let prefix = "";
    if (/^(Title|Heading1)$/i.test(style) || style === "Title") prefix = "# ";
    else if (/^Heading([2-6])$/i.test(style)) {
      const level = Number(RegExp.$1);
      prefix = "#".repeat(Math.min(4, Math.max(2, level))) + " ";
    } else if (/^Heading/i.test(style)) prefix = "## ";

    const segments = p.split(/<w:br\b[^>]*w:type="page"[^>]*\/>|<w:lastRenderedPageBreak\b[^>]*\/>/g);
    for (let segIndex = 0; segIndex < segments.length; segIndex++) {
      if (segIndex > 0) {
        pages.push({ page: pages.length + 1, text: "" });
      }
      const seg = segments[segIndex];
      const runs: string[] = [];
      const tokenRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g;
      let m: RegExpExecArray | null;
      while ((m = tokenRegex.exec(seg))) {
        if (m[1] !== undefined) runs.push(decodeXmlEntities(m[1]));
        else runs.push(" ");
      }
      const text = runs.join("").replace(/\s+/g, " ").trim();
      if (text) pushLine(prefix + text);
    }
  };

  const appendTable = (tbl: string) => {
    const rows = tbl.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) ?? [];
    for (const row of rows) {
      const cells = row.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) ?? [];
      const cellTexts: string[] = [];
      for (const cell of cells) {
        const texts = [...cell.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) =>
          decodeXmlEntities(m[1]),
        );
        const cellText = texts.join(" ").replace(/\s+/g, " ").trim();
        if (cellText) cellTexts.push(cellText);
      }
      if (cellTexts.length === 0) continue;
      pushLine(`• ${cellTexts.join(" | ")}`);
    }
  };

  const bodyMatch = /<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(xml);
  const body = bodyMatch ? bodyMatch[1] : xml;
  const blockRegex = /<w:tbl\b[^>]*>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(body))) {
    const block = blockMatch[0];
    if (block.startsWith("<w:tbl")) appendTable(block);
    else appendParagraph(block);
  }

  while (pages.length > 1 && !pages[pages.length - 1].text.trim()) pages.pop();
  return finish(pages);
}

async function extractPptx(bytes: Uint8Array): Promise<BrowserExtractionResult> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new BrowserExtractionError("INVALID_FILE", "Không mở được file PowerPoint (.pptx) này.");
  }
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = Number(/slide(\d+)\.xml$/.exec(a)?.[1] ?? 0);
      const nb = Number(/slide(\d+)\.xml$/.exec(b)?.[1] ?? 0);
      return na - nb;
    });
  if (slideNames.length === 0) {
    throw new BrowserExtractionError(
      "INVALID_FILE",
      "Không tìm thấy slide nào trong file PowerPoint. Em hãy kiểm tra lại file nhé.",
    );
  }
  const pages: BrowserExtractedPage[] = [];
  for (let i = 0; i < slideNames.length; i++) {
    const xml = await zip.files[slideNames[i]].async("string");
    const paragraphs = xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g) ?? [];
    const lines: string[] = [];
    for (const para of paragraphs) {
      const texts = [...para.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) =>
        decodeXmlEntities(m[1]),
      );
      const line = texts.join("").replace(/\s+/g, " ").trim();
      if (line) lines.push(line);
    }
    const text = lines
      .map((line, idx) => (idx === 0 && line.length <= 100 ? `# ${line}` : line))
      .join("\n");
    pages.push({ page: i + 1, text });
  }
  return finish(pages, slideNames[0]);
}

function extractTxt(bytes: Uint8Array): BrowserExtractionResult {
  let text = "";
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    text = new TextDecoder("utf-16le").decode(bytes.subarray(2));
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    text = new TextDecoder("utf-16be").decode(bytes.subarray(2));
  } else {
    text = new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
    const bad = (text.match(/\uFFFD/g) ?? []).length;
    if (bad > text.length * 0.03) {
      try {
        text = new TextDecoder("windows-1252").decode(bytes);
      } catch {
        /* giữ nguyên utf8 */
      }
    }
  }
  text = text.replace(/\r\n?/g, "\n");
  const rawPages = text.split("\f");
  const pages = rawPages.map((p, idx) => ({ page: idx + 1, text: p }));
  return finish(pages);
}

export async function extractDocumentBrowser(
  bytes: Uint8Array,
  fileType: FileType,
): Promise<BrowserExtractionResult> {
  if (!bytes || bytes.length === 0) {
    throw new BrowserExtractionError("EMPTY_FILE", "File rỗng. Em hãy chọn file khác nhé.");
  }
  switch (fileType) {
    case "pdf":
      return extractPdf(bytes);
    case "docx":
      return extractDocx(bytes);
    case "pptx":
      return extractPptx(bytes);
    case "txt":
      return extractTxt(bytes);
    default:
      throw new BrowserExtractionError("INVALID_FILE", "Định dạng file chưa được hỗ trợ.");
  }
}
