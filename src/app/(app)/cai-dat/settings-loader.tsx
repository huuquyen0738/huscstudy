"use client";

import { useCallback } from "react";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import type { UserPublic } from "@/lib/types";
import { SettingsView } from "./settings-view";

export function SettingsLoader() {
  const loadProfile = useCallback(
    () => apiGet<{ user: UserPublic }>("/api/profile").then((data) => data.user),
    [],
  );
  const { data: user, error, retry } = useAsyncData("settings-profile", loadProfile);

  if (error) {
    return <PageMessage title="Chưa mở được cài đặt" message={error.message} onRetry={retry} />;
  }
  if (!user) return <PageLoading label="Đang mở cài đặt…" />;

  return <SettingsView user={user} />;
}
