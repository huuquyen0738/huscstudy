import type { NextResponse } from "next/server";
import { jsonError } from "./api";
import type { Database, DocumentRecord, Lesson, User } from "./types";
import { getCurrentUser } from "./profile";
import { getDb } from "./db";

export type GuardResult =
  | { ok: true; user: User; db: Database }
  | { ok: false; response: NextResponse };

/** Mọi API nghiệp vụ đều cần hồ sơ khảo sát (cookie) — không cần đăng nhập. */
export async function requireProfile(): Promise<GuardResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: jsonError(401, "NO_PROFILE", "Em hãy hoàn tất khảo sát ngắn trước khi bắt đầu học nhé."),
    };
  }
  return { ok: true, user, db: getDb() };
}

export function findOwnedDocument(
  db: Database,
  userId: string,
  docId: string,
): DocumentRecord | null {
  return db.documents.find((d) => d.id === docId && d.userId === userId) ?? null;
}

export function findOwnedLesson(
  db: Database,
  userId: string,
  lessonId: string,
): { lesson: Lesson; doc: DocumentRecord } | null {
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const doc = db.documents.find((d) => d.id === lesson.documentId && d.userId === userId);
  if (!doc) return null;
  return { lesson, doc };
}

export function ownedLessonIds(db: Database, userId: string): Set<string> {
  const docIds = new Set(db.documents.filter((d) => d.userId === userId).map((d) => d.id));
  return new Set(db.lessons.filter((l) => docIds.has(l.documentId)).map((l) => l.id));
}
