import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-states";
import { LibraryLoader } from "./library-loader";

export const metadata: Metadata = {
  title: "Thư viện",
};

export default function LibraryPage() {
  return (
    <Suspense fallback={<PageLoading label="Đang mở thư viện…" />}>
      <LibraryLoader />
    </Suspense>
  );
}
