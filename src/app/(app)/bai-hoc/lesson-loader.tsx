"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageLoading, PageMessage } from "@/components/page-states";
import { useAsyncData } from "@/components/use-api";
import { apiGet } from "@/lib/client";
import { LEVEL_COOKIE } from "@/lib/constants";
import type { LessonDetailDTO, Level, NoteDTO } from "@/lib/types";
import { Classroom } from "./classroom";

function normalizeLevel(raw: string | null | undefined): Level {
  return raw === "easy" || raw === "deep" ? raw : "normal";
}

function readLevelCookie(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${LEVEL_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const item = part.trim();
    if (item.startsWith(prefix)) return decodeURIComponent(item.slice(prefix.length));
  }
  return null;
}

function queryToLevel(raw: string | null, cookieLevel: Level): Level {
  return raw === "easy" || raw === "normal" || raw === "deep" ? raw : cookieLevel;
}

export function LessonLoader() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const queryLevel = searchParams.get("level");
  // Mức độ ưu tiên: tham số ?level= → lựa chọn đã lưu trong cookie → "normal".
  const [cookieLevel] = useState<Level>(() => normalizeLevel(readLevelCookie()));
  const level = queryToLevel(queryLevel, cookieLevel);

  const loadLesson = useCallback(async () => {
    const [lesson, noteList] = await Promise.all([
      apiGet<LessonDetailDTO>(`/api/lessons/${encodeURIComponent(id)}?level=${level}`),
      apiGet<{ notes: NoteDTO[] }>(`/api/notes?lessonId=${encodeURIComponent(id)}`),
    ]);
    return { lesson, notes: noteList.notes };
  }, [id, level]);
  const { data, error, retry } = useAsyncData(`lesson:${id}:${level}`, loadLesson, {
    enabled: id.length > 0,
  });

  if (!id) {
    return (
      <PageMessage
        title="Không tìm thấy bài học"
        message="Đường dẫn chưa có mã bài học. Em hãy mở lại từ tài liệu nhé."
      />
    );
  }
  if (error) {
    if (error.status === 404) {
      return (
        <PageMessage
          title="Không tìm thấy bài học"
          message="Bài học này không còn trong tài liệu của em (có thể tài liệu đã bị xoá hoặc đường dẫn chưa đúng)."
        />
      );
    }
    return <PageMessage title="Chưa mở được bài học" message={error.message} onRetry={retry} />;
  }
  if (!data) return <PageLoading label="Đang chuẩn bị lớp học…" />;

  return (
    <Classroom
      key={`${data.lesson.id}:${data.lesson.level}`}
      initialLesson={data.lesson}
      initialNotes={data.notes}
    />
  );
}
