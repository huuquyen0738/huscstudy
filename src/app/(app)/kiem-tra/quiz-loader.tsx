"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { QuizPayload } from "@/lib/types";
import { QuizRoom } from "./quiz-room";

export function QuizLoader() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";

  const loadQuiz = useCallback(
    () => apiGet<QuizPayload>(`/api/lessons/${encodeURIComponent(id)}/quiz`),
    [id],
  );
  const { data: quiz, error, retry } = useAsyncData(`quiz:${id}`, loadQuiz, {
    enabled: id.length > 0,
  });

  if (!id) {
    return (
      <PageMessage
        title="Không tìm thấy bài kiểm tra"
        message="Đường dẫn chưa có mã bài học. Em hãy mở lại từ bài giảng nhé."
      />
    );
  }
  if (error) {
    if (error.status === 404) {
      return (
        <PageMessage
          title="Không tìm thấy bài kiểm tra"
          message="Bài kiểm tra này không còn trong tài liệu của em. Em hãy quay lại thư viện để chọn bài khác nhé."
        />
      );
    }
    return (
      <PageMessage title="Chưa mở được bài kiểm tra" message={error.message} onRetry={retry} />
    );
  }
  if (!quiz) return <PageLoading label="Đang mở phòng kiểm tra…" />;

  return <QuizRoom key={quiz.lesson.id} initialQuiz={quiz} />;
}
