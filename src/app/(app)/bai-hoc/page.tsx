import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-states";
import { LessonLoader } from "./lesson-loader";

export const metadata: Metadata = {
  title: "Bài giảng",
  description: "Bài giảng có thầy Minh hoặc cô My giảng kèm bảng phấn, phụ đề, hỏi đáp và kiểm tra ngắn.",
};

export default function LessonPage() {
  return (
    <Suspense fallback={<PageLoading label="Đang chuẩn bị lớp học…" />}>
      <LessonLoader />
    </Suspense>
  );
}
