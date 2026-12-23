import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { PROFILE_COOKIE } from "./constants";
import { getDb } from "./db";
import type { User } from "./types";

/** Cookie chỉ đặt Secure khi ứng dụng thực sự chạy qua HTTPS. */
export function shouldUseSecureCookies(): boolean {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return url.startsWith("https://");
}

export function getUserById(userId: string | undefined | null): User | null {
  if (!userId) return null;
  const db = getDb();
  return db.users.find((u) => u.id === userId) ?? null;
}

/** Đọc hồ sơ người học hiện tại từ cookie (không phải đăng nhập — chỉ là mã hồ sơ khảo sát). */
export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const id = cookieStore.get(PROFILE_COOKIE)?.value;
  return getUserById(id);
}

export function attachProfileCookie(res: NextResponse, userId: string): void {
  res.cookies.set({
    name: PROFILE_COOKIE,
    value: userId,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 2,
    secure: shouldUseSecureCookies(),
  });
}

export function clearProfileCookie(res: NextResponse): void {
  res.cookies.set({
    name: PROFILE_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: shouldUseSecureCookies(),
  });
}
