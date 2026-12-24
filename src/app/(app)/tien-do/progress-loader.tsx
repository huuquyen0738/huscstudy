"use client";

import { useCallback } from "react";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { StatsData } from "@/lib/stats";
import type { FileType, UserPublic } from "@/lib/types";
import { ProgressView } from "./progress-view";

interface StatsResponse {
  stats: StatsData;
  user: UserPublic;
  fileTypes: Record<string, FileType>;
}

export function ProgressLoader() {
  const loadStats = useCallback(() => apiGet<StatsResponse>("/api/stats"), []);
  const { data, error, retry } = useAsyncData("stats", loadStats);

  if (error) {
    return (
      <PageMessage
        title="Chưa tải được tiến độ học tập"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (!data) return <PageLoading label="Đang tổng hợp tiến độ học tập…" />;

  return (
    <ProgressView
      stats={data.stats}
      user={data.user}
      fileTypeById={new Map(Object.entries(data.fileTypes ?? {}))}
    />
  );
}
