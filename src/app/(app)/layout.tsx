"use client";

import { useCallback, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import { getMaxFileMb } from "@/lib/constants";
import type { UserPublic } from "@/lib/types";

/**
 * Khung ứng dụng phía trình duyệt: tự kiểm tra hồ sơ qua API (máy chủ hoặc cục bộ ở bản tĩnh),
 * đưa về trang khảo sát nếu chưa có hồ sơ, rồi mới dựng AppShell và các trang con.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  const loadProfile = useCallback(
    () => apiGet<{ user: UserPublic }>("/api/profile").then((data) => data.user),
    [],
  );
  const { data: user, error, retry } = useAsyncData("app-profile", loadProfile);

  if (error) {
    return (
      <div className="paper-texture flex min-h-dvh items-center justify-center">
        <PageMessage
          title="Chưa mở được hồ sơ học tập"
          message={error.message}
          onRetry={retry}
          backHref="/"
          backLabel="Về trang chủ"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="paper-texture flex min-h-dvh flex-col justify-center">
        <PageLoading label="Đang mở hồ sơ học tập của em…" />
      </div>
    );
  }

  return (
    <AppShell user={user} initialDue={0} maxFileMb={getMaxFileMb()}>
      {children}
    </AppShell>
  );
}
