import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDailyDocLimit } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { buildDocumentSummary } from "@/lib/dto";
import { getCurrentUser } from "@/lib/profile";
import { normalizeUsage } from "@/lib/profiles";
import { LibraryView } from "./library-view";

export const metadata: Metadata = {
  title: "Thư viện",
};

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ chao?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  const db = getDb();
  normalizeUsage(user);
  const docs = db.documents
    .filter((d) => d.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((d) => buildDocumentSummary(db, d));
  const params = await searchParams;

  return (
    <LibraryView
      initialDocs={docs}
      initialUsage={{ ...user.usage }}
      dailyLimit={getDailyDocLimit()}
      userName={user.name}
      justOnboarded={params.chao === "1"}
    />
  );
}
