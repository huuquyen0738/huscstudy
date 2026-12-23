import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { toUserPublic } from "@/lib/dto";
import { getCurrentUser } from "@/lib/profile";
import { SettingsView } from "./settings-view";

export const metadata: Metadata = {
  title: "Cài đặt",
  description:
    "Chỉnh hồ sơ học tập, mục tiêu mỗi ngày, giọng đọc, giao diện và bắt đầu lại từ khảo sát.",
};

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");
  return <SettingsView user={toUserPublic(user)} />;
}
