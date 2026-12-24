import type { Metadata } from "next";
import { ReviewLoader } from "./review-loader";

export const metadata: Metadata = {
  title: "Ôn tập",
  description:
    "Ôn lại đúng lúc: những câu em từng làm sai quay lại sau 1, 3 rồi 7 ngày để nhớ lâu hơn.",
};

export default function ReviewPage() {
  return <ReviewLoader />;
}
