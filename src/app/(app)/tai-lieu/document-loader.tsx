"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { DocumentDetailDTO } from "@/lib/types";
import { DocumentView } from "./document-view";

export function DocumentLoader() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";

  const loadDocument = useCallback(
    () => apiGet<DocumentDetailDTO>(`/api/documents/${encodeURIComponent(id)}`),
    [id],
  );
  const { data: detail, error, retry } = useAsyncData(`document:${id}`, loadDocument, {
    enabled: id.length > 0,
  });

  if (!id) {
    return (
      <PageMessage
        title="Không tìm thấy tài liệu"
        message="Đường dẫn chưa có mã tài liệu. Em hãy mở lại từ thư viện nhé."
      />
    );
  }
  if (error) {
    if (error.status === 404) {
      return (
        <PageMessage
          title="Không tìm thấy tài liệu"
          message="Tài liệu này không còn trong thư viện của em (có thể em đã xoá hoặc đường dẫn chưa đúng)."
        />
      );
    }
    return <PageMessage title="Chưa mở được tài liệu" message={error.message} onRetry={retry} />;
  }
  if (!detail) return <PageLoading label="Đang mở tài liệu…" />;

  return <DocumentView key={detail.document.id} initialDetail={detail} />;
}
