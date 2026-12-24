import type { Metadata } from "next";
import { OnboardingGate } from "./onboarding-gate";

export const metadata: Metadata = {
  title: "Khảo sát 30 giây",
  description:
    "Cho thầy biết tên, em là học sinh hay sinh viên, lớp mấy và ngành gì — không cần đăng nhập hay mật khẩu.",
};

export default function OnboardingPage() {
  return <OnboardingGate />;
}
