import type { Metadata } from "next";
import { SettingsLoader } from "./settings-loader";

export const metadata: Metadata = {
  title: "Cài đặt",
  description:
    "Chỉnh hồ sơ học tập, mục tiêu mỗi ngày, giọng đọc, giao diện và bắt đầu lại từ khảo sát.",
};

export default function SettingsPage() {
  return <SettingsLoader />;
}
