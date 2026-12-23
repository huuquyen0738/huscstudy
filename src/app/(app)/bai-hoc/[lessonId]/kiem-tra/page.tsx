import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/profile";
import { buildQuizPayload } from "@/lib/quiz";
import { QuizRoom } from "./quiz-room";

type PageProps = { params: Promise<{ lessonId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return { title: "Kiểm tra" };
  const { lessonId } = await params;
  const db = getDb();
  const lesson = db.lessons.find((l) => l.id === lessonId);
  return {
    title: lesson ? `Kiểm tra: ${lesson.title}` : "Kiểm tra",
    description: lesson ? `Bài kiểm tra ngắn cho bài giảng ${lesson.title}.` : undefined,
  };
}

export default async function QuizPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  const { lessonId } = await params;
  const db = getDb();
  const quiz = buildQuizPayload(db, user.id, lessonId);
  if (!quiz) notFound();

  return <QuizRoom key={quiz.lesson.id} initialQuiz={quiz} />;
}
