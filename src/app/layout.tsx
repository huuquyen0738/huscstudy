import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Lora, Patrick_Hand } from "next/font/google";
import { ToastProvider } from "@/components/toast";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const patrickHand = Patrick_Hand({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--font-patrick-hand",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HuscStudy — Gia sư tài liệu thông minh",
    template: "%s · HuscStudy",
  },
  description:
    "Tải lên một tài liệu PDF, DOCX, PPTX hay TXT — HuscStudy biến nó thành bài giảng dễ hiểu có thầy vừa nói vừa viết bảng, câu hỏi kiểm tra và lịch ôn tập. Không cần đăng ký, chỉ 30 giây khảo sát.",
  applicationName: "HuscStudy",
  // Không gửi Referer khi lấy giọng đọc / tài nguyên ngoài: Google TTS công khai
  // từ chối (404) nếu nhận Referer của trang GitHub Pages.
  referrer: "no-referrer",
  keywords: [
    "HuscStudy",
    "gia sư tài liệu",
    "học bằng bài giảng",
    "tóm tắt tài liệu",
    "ôn tập ngắt quãng",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4faff" },
    { media: "(prefers-color-scheme: dark)", color: "#071522" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnam.variable} ${lora.variable} ${patrickHand.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <noscript>
          <style>{`[data-intro-gate]{display:none!important}`}</style>
        </noscript>
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
