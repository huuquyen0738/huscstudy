import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/profile";
import { SurveyForm } from "./survey-form";

export const metadata: Metadata = {
  title: "Khảo sát 30 giây",
  description:
    "Cho thầy biết tên, em là học sinh hay sinh viên, lớp mấy và ngành gì — không cần đăng nhập hay mật khẩu.",
};

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/thu-vien");
  return <SurveyForm />;
}
