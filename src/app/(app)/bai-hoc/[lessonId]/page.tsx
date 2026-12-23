import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { LEVEL_COOKIE } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { buildLessonDetail } from "@/lib/dto";
import { listNotesForUser } from "@/lib/notes";
import { getCurrentUser } from "@/lib/profile";
import type { Level } from "@/lib/types";
import { Classroom } from "./classroom";

type PageProps = { params: Promise<{ lessonId: string }>; searchParams?: Promise<{ level?: string }> };

function normalizeLevel(raw: string | undefined | null): Level {
  return raw === "easy" || raw === "deep" ? raw : "normal";
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return { title: "Bài giảng" };
  const { lessonId } = await params;
  const db = getDb();
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return { title: "Bài giảng" };
  return {
    title: lesson.title,
    description: lesson.summary[0] ?? "Bài giảng có thầy Husc giảng kèm bảng phấn và phụ đề.",
  };
}

export default async function LessonPage({ params, searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  const { lessonId } = await params;

  const cookieStore = await cookies();
  const query = searchParams ? await searchParams : undefined;
  const level = normalizeLevel(query?.level ?? cookieStore.get(LEVEL_COOKIE)?.value);

  const db = getDb();
  const detail = buildLessonDetail(db, user.id, lessonId, level);
  if (!detail) notFound();

  const notes = listNotesForUser(db, user, lessonId);

  return <Classroom key={detail.id} initialLesson={detail} initialNotes={notes} />;
}
