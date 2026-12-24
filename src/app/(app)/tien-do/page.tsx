import type { Metadata } from "next";
import { ProgressLoader } from "./progress-loader";

export const metadata: Metadata = {
  title: "Tiến độ học tập",
  description:
    "Theo dõi chuỗi ngày học, thời gian tích luỹ, độ chính xác làm bài và tiến độ từng tài liệu của em.",
};

export default function ProgressPage() {
  return <ProgressLoader />;
}
