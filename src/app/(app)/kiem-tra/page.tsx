import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-states";
import { QuizLoader } from "./quiz-loader";

export const metadata: Metadata = {
  title: "Kiểm tra",
  description: "Bài kiểm tra ngắn cuối bài: 3 câu trắc nghiệm, giải thích ngay kèm số trang tài liệu.",
};

export default function QuizPage() {
  return (
    <Suspense fallback={<PageLoading label="Đang mở phòng kiểm tra…" />}>
      <QuizLoader />
    </Suspense>
  );
}
