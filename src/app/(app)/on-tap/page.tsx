import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/profile";
import { buildTodayReviews } from "@/lib/reviews";
import { ReviewView } from "./review-view";

export const metadata: Metadata = {
  title: "Ôn tập",
  description:
    "Ôn lại đúng lúc: những câu em từng làm sai quay lại sau 1, 3 rồi 7 ngày để nhớ lâu hơn.",
};

export default async function ReviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  const db = getDb();
  const initialData = buildTodayReviews(db, user.id);
  return <ReviewView initialData={initialData} />;
}
