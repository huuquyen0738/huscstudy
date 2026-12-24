"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import { SurveyForm } from "./survey-form";

/** Nếu đã có hồ sơ thì vào thẳng thư viện, chưa có thì mở khảo sát 30 giây. */
export function OnboardingGate() {
  const router = useRouter();
  const loadProfile = useCallback(() => apiGet<{ user: unknown }>("/api/profile"), []);
  const { data, error, retry } = useAsyncData("onboarding-profile", loadProfile, {
    redirectOn401: false,
  });

  useEffect(() => {
    if (data) router.replace("/thu-vien");
  }, [data, router]);

  const noProfile = error?.status === 401;

  if (error && !noProfile) {
    return (
      <main className="paper-texture flex min-h-dvh items-center justify-center">
        <PageMessage
          title="Chưa kiểm tra được hồ sơ"
          message={error.message}
          onRetry={retry}
          backHref="/"
          backLabel="Về trang chủ"
        />
      </main>
    );
  }
  if (noProfile) {
    return <SurveyForm />;
  }
  return (
    <main className="paper-texture flex min-h-dvh flex-col justify-center">
      <PageLoading label={data ? "Đang vào thư viện của em…" : "Đang kiểm tra hồ sơ của em…"} />
    </main>
  );
}
