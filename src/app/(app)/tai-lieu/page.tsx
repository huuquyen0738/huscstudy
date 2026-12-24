import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-states";
import { DocumentLoader } from "./document-loader";

export const metadata: Metadata = {
  title: "Tài liệu",
  description: "Lộ trình bài giảng, phân tích nội dung và hỏi đáp theo trang cho tài liệu của em.",
};

export default function DocumentPage() {
  return (
    <Suspense fallback={<PageLoading label="Đang mở tài liệu…" />}>
      <DocumentLoader />
    </Suspense>
  );
}
