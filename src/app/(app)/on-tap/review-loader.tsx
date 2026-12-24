"use client";

import { useCallback } from "react";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { TodayReviewsDTO } from "@/lib/types";
import { ReviewView } from "./review-view";

export function ReviewLoader() {
  const loadReviews = useCallback(() => apiGet<TodayReviewsDTO>("/api/reviews/today"), []);
  const { data, error, retry } = useAsyncData("reviews-today", loadReviews);

  if (error) {
    return (
      <PageMessage
        title="Chưa tải được lịch ôn tập"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (!data) return <PageLoading label="Đang tải lịch ôn tập…" />;

  return <ReviewView initialData={data} />;
}
