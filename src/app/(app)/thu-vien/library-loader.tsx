"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { DocumentSummaryDTO, UserPublic } from "@/lib/types";
import { LibraryView } from "./library-view";

export function LibraryLoader() {
  const searchParams = useSearchParams();
  const justOnboarded = searchParams.get("chao") === "1";

  const loadLibrary = useCallback(async () => {
    const [profile, list] = await Promise.all([
      apiGet<{ user: UserPublic }>("/api/profile"),
      apiGet<{ documents: DocumentSummaryDTO[] }>("/api/documents"),
    ]);
    return { docs: list.documents, userName: profile.user.name };
  }, []);
  const { data, error, retry } = useAsyncData("library", loadLibrary);

  if (error) {
    return (
      <PageMessage
        title="Chưa mở được thư viện"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (!data) return <PageLoading label="Đang mở thư viện…" />;

  return (
    <LibraryView
      initialDocs={data.docs}
      userName={data.userName}
      justOnboarded={justOnboarded}
    />
  );
}
