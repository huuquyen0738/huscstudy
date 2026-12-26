import { asString, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { answerFromPages, pagesFromChunks } from "@/lib/qa";
import { answerQuestionWithAi, type AskHistoryTurn } from "@/lib/qa-ai";
import { findOwnedLesson, requireProfile } from "@/lib/route-helpers";
import { normalizeTeacherChoice } from "@/lib/teacher-address";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function parseHistory(value: unknown): AskHistoryTurn[] {
  if (!Array.isArray(value)) return [];
  const out: AskHistoryTurn[] = [];
  for (const item of value.slice(-6)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const role = obj.role === "user" ? "user" : obj.role === "assistant" ? "assistant" : null;
    const text = asString(obj.text, 600).replace(/\s+/g, " ").trim();
    if (role && text) out.push({ role, text });
  }
  return out;
}

/** Hỏi giáo viên: ưu tiên AI trả lời bám sát tài liệu (kèm trang trích dẫn), dự phòng bộ trả lời cục bộ. */
export async function POST(req: Request, { params }: Ctx) {
  const guard = await requireProfile();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const { user, db } = guard;
  const owned = findOwnedLesson(db, user.id, id);
  if (!owned) return jsonError(404, "NOT_FOUND", "Không tìm thấy bài học này.");

  const body = await readJsonBody<Record<string, unknown>>(req);
  const question = asString(body?.question, 400);
  if (question.length < 3) {
    return jsonError(422, "VALIDATION", "Em hãy nhập câu hỏi dài hơn một chút (ít nhất 3 ký tự) nhé.");
  }
  const teacher = normalizeTeacherChoice(body?.teacher);
  const roleLower = teacher === "co" ? "cô" : "thầy";

  const chunks = db.chunks
    .filter((c) => c.documentId === owned.doc.id)
    .sort((a, b) => a.page - b.page);
  if (chunks.length === 0) {
    return jsonOk({
      answer: `Tài liệu này chưa có nội dung văn bản để ${roleLower} tra cứu. Em hãy xem lại bài giảng hoặc tải tài liệu khác nhé.`,
      pages: [],
      grounded: false,
      source: "local",
    });
  }

  const pages = pagesFromChunks(chunks);
  const history = parseHistory(body?.history);

  const aiAnswer = await answerQuestionWithAi(question, pages, {
    lang: owned.doc.language,
    lessonTitle: owned.lesson.title,
    docTitle: owned.doc.title,
    keyPoints: owned.lesson.keyPoints,
    history,
    teacher,
  });
  if (aiAnswer) return jsonOk(aiAnswer);

  const response = answerFromPages(question, pages, owned.doc.language, teacher);
  return jsonOk(response);
}
