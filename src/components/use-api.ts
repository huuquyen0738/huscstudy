"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, errorMessage } from "@/lib/client";

export interface ApiError {
  status: number;
  message: string;
}

interface AsyncState<T> {
  key: string;
  data?: T;
  error?: ApiError;
}

/**
 * Tải dữ liệu phía trình duyệt từ API (máy chủ hoặc API cục bộ ở bản tĩnh), có nút thử lại.
 *
 * - `key`: đổi key (ví dụ đổi id) là tự tải lại; khi key đổi, trạng thái cũ không bị hiển thị nhầm.
 * - `load`: hàm tải ổn định (bọc `useCallback`) trả Promise dữ liệu.
 * - Tự chuyển về `/bat-dau` khi gặp 401 (trừ khi `redirectOn401: false`).
 */
export function useAsyncData<T>(
  key: string,
  load: () => Promise<T>,
  options?: { enabled?: boolean; redirectOn401?: boolean },
) {
  const router = useRouter();
  const enabled = options?.enabled ?? true;
  const redirectOn401 = options?.redirectOn401 ?? true;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AsyncState<T> | null>(null);
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    (async () => {
      try {
        const data = await load();
        if (alive) setState({ key: requestKey, data });
      } catch (err) {
        if (!alive) return;
        if (redirectOn401 && err instanceof ApiClientError && err.status === 401) {
          router.replace("/bat-dau");
          return;
        }
        setState({
          key: requestKey,
          error: {
            status: err instanceof ApiClientError ? err.status : 0,
            message: errorMessage(err),
          },
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled, redirectOn401, load, requestKey, router]);

  const current = state && state.key === requestKey ? state : null;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: enabled && !current,
    retry,
  };
}
