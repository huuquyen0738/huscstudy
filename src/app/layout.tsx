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
    default: "EduFlow — Học tập theo một lộ trình liền mạch",
    template: "%s · EduFlow",
  },
  description:
    "Biến tài liệu dài dòng thành một lộ trình học ngắn gọn. Tải lên PDF, DOCX, PPTX hay TXT — EduFlow soạn bài giảng 5 bước có thầy Minh hoặc cô My vừa nói vừa viết bảng, kèm câu hỏi kiểm tra, hỏi đáp bám tài liệu và lịch ôn tập 1 · 3 · 7 ngày. Không cần đăng ký, chỉ 30 giây khảo sát.",
  applicationName: "EduFlow",
  // Không gửi Referer khi lấy giọng đọc / tài nguyên ngoài: Google TTS công khai
  // từ chối (404) nếu nhận Referer của trang GitHub Pages.
  referrer: "no-referrer",
  keywords: [
    "EduFlow",
    "lộ trình học",
    "học tập liền mạch",
    "tóm tắt tài liệu",
    "bài giảng thông minh",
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
