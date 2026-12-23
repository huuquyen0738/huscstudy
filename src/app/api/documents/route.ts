import fs from "node:fs";
import path from "node:path";
import { jsonError, jsonOk } from "@/lib/api";
import { getDailyDocLimit, getMaxFileMb } from "@/lib/constants";
import { getUploadsDir } from "@/lib/db";
import { buildDocumentSummary } from "@/lib/dto";
import { fileTypeFromName } from "@/lib/extract";
import { startProcessing, resumeProcessingForUser } from "@/lib/processor";
import { normalizeUsage, touchUsage } from "@/lib/profiles";
import { requireProfile } from "@/lib/route-helpers";
import { titleFromFilename } from "@/lib/text";
import type { DocumentRecord } from "@/lib/types";
import { saveDb } from "@/lib/db";
import { todayKey, uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Danh sách tài liệu của hồ sơ hiện tại (dùng cả cho polling trạng thái xử lý). */
export async function GET() {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;
  resumeProcessingForUser(user.id);
  const documents = db.documents
    .filter((d) => d.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((d) => buildDocumentSummary(db, d));
  normalizeUsage(user);
  return jsonOk({
    documents,
    usage: { ...user.usage },
    dailyLimit: getDailyDocLimit(),
  });
}

/** Tải tài liệu lên: lưu file, tạo bản ghi "processing" rồi soạn bài giảng ở chế độ nền. */
export async function POST(req: Request) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { user, db } = guard;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "INVALID_BODY", "Không đọc được dữ liệu tải lên. Em hãy thử lại nhé.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError(400, "NO_FILE", "Em hãy chọn một tệp tài liệu để tải lên nhé.");
  }

  const fileType = fileTypeFromName(file.name || "");
  if (!fileType) {
    return jsonError(
      415,
      "UNSUPPORTED_TYPE",
      "Định dạng file chưa được hỗ trợ. HuscStudy nhận PDF, DOCX, PPTX và TXT — em hãy kiểm tra lại đuôi file nhé.",
    );
  }

  const maxBytes = getMaxFileMb() * 1024 * 1024;
  if (file.size <= 0) {
    return jsonError(400, "EMPTY_FILE", "Tệp này rỗng. Em hãy chọn tệp khác nhé.");
  }
  if (file.size > maxBytes) {
    return jsonError(
      413,
      "FILE_TOO_LARGE",
      `Tệp nặng ${(file.size / 1024 / 1024).toFixed(1)} MB, vượt quá giới hạn ${getMaxFileMb()} MB. Em hãy nén hoặc tách nhỏ tài liệu nhé.`,
    );
  }

  normalizeUsage(user);
  const limit = getDailyDocLimit();
  if (user.usage.docsProcessed >= limit) {
    return jsonError(
      429,
      "DAILY_LIMIT",
      `Hôm nay em đã tải lên ${limit} tài liệu (giới hạn mỗi ngày). Em quay lại vào ngày mai hoặc xoá bớt tài liệu cũ nhé.`,
    );
  }

  const titleRaw = typeof form.get("title") === "string" ? String(form.get("title")) : "";
  const cleanTitle =
    titleRaw.replace(/\s+/g, " ").trim().slice(0, 120) || titleFromFilename(file.name || "Tài liệu");

  const docId = uid("doc");
  const storedPath = path.join(/*turbopackIgnore: true*/ getUploadsDir(), `${docId}.${fileType}`);
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(storedPath, buffer);
  } catch {
    return jsonError(500, "STORAGE_ERROR", "Không lưu được tệp trên máy chủ. Em hãy thử lại nhé.");
  }

  const now = new Date().toISOString();
  const doc: DocumentRecord = {
    id: docId,
    userId: user.id,
    title: cleanTitle,
    fileName: (file.name || `tai-lieu.${fileType}`).slice(0, 180),
    fileType,
    fileSize: file.size,
    filePath: storedPath,
    pageCount: 0,
    status: "processing",
    progress: 5,
    processingStep: 1,
    processingLabel: "Đang đọc tài liệu…",
    errorCode: null,
    errorMessage: null,
    language: "vi",
    createdAt: now,
    updatedAt: now,
    processingStartedAt: now,
  };
  db.documents.push(doc);
  touchUsage(user);
  saveDb(db);
  startProcessing(docId);

  return jsonOk(
    {
      document: buildDocumentSummary(db, doc),
      usage: { ...user.usage },
      date: todayKey(),
    },
    { status: 201 },
  );
}
