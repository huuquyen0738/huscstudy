import type { Database, Note, NoteDTO, User } from "./types";

export function toNoteDTO(db: Database, note: Note): NoteDTO | null {
  const lesson = db.lessons.find((l) => l.id === note.lessonId);
  if (!lesson) return null;
  const doc = db.documents.find((d) => d.id === lesson.documentId);
  if (!doc) return null;
  const sentence = lesson.sentences.find((s) => s.id === note.sentenceId);
  return {
    id: note.id,
    lessonId: note.lessonId,
    sentenceId: note.sentenceId,
    text: note.text,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    sentenceText: sentence?.text ?? "",
    lessonTitle: lesson.title,
    documentId: doc.id,
  };
}

export function listNotesForUser(db: Database, user: User, lessonId?: string): NoteDTO[] {
  const docIds = new Set(db.documents.filter((d) => d.userId === user.id).map((d) => d.id));
  const lessonIds = new Set(db.lessons.filter((l) => docIds.has(l.documentId)).map((l) => l.id));
  return db.notes
    .filter(
      (n) => n.userId === user.id && lessonIds.has(n.lessonId) && (!lessonId || n.lessonId === lessonId),
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((n) => toNoteDTO(db, n))
    .filter((n): n is NoteDTO => n !== null);
}
