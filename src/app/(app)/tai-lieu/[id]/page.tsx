import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { buildDocumentDetail } from "@/lib/dto";
import { resumeProcessingForUser } from "@/lib/processor";
import { getCurrentUser } from "@/lib/profile";
import { DocumentView } from "./document-view";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return { title: "Tài liệu" };
  const { id } = await params;
  const db = getDb();
  const doc = db.documents.find((d) => d.id === id && d.userId === user.id);
  return {
    title: doc?.title ?? "Tài liệu",
    description: doc ? `Lộ trình bài giảng cho tài liệu ${doc.title}.` : undefined,
  };
}

export default async function DocumentPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  const { id } = await params;
  resumeProcessingForUser(user.id);
  const db = getDb();
  const detail = buildDocumentDetail(db, user.id, id);
  if (!detail) notFound();

  return <DocumentView initialDetail={detail} />;
}
