import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Dna,
  Gauge,
  Gift,
  Github,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Teacher } from "@/components/teacher";
import { APK_URL, REPO_URL } from "@/lib/site-links";

/* ──────────────────────────── Thư viện mẫu ──────────────────────────── */

export function SampleLibrarySection() {
  return (
    <section id="thu-vien-mau" className="relative scroll-mt-24 border-y border-line bg-surface/50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
              <span className="h-px w-6 bg-brand/50" aria-hidden />
              Thư viện mẫu
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl">
              Học thử ngay với hai tài liệu{" "}
              <span className="italic text-brand">thầy soạn sẵn.</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-2">
              Hoàn tất khảo sát 30 giây, thầy tặng kèm hai khóa học mẫu này để em xem thầy giảng
              trước khi tải tài liệu của riêng mình.
            </p>
          </div>
          <Link
            href="/thu-vien"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:border-brand/40 hover:text-brand"
          >
            Mở thư viện
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Tài liệu mẫu 1 */}
          <Link
            href="/thu-vien"
            className="group flex flex-col overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_22px_48px_-34px_rgb(var(--shadow)/0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_32px_60px_-34px_rgb(var(--shadow)/0.5)]"
          >
            <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#0b3f6b] via-[#0e5a94] to-[#2b8fd0] p-6 text-[#f6fbff] sm:p-7">
              <svg className="pointer-events-none absolute -right-10 -top-12 size-56 text-white/10" viewBox="0 0 200 200" fill="none" aria-hidden>
                <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="2" strokeDasharray="3 8" />
                <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="36" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <Dna className="pointer-events-none absolute -bottom-8 right-4 size-44 text-white/10" aria-hidden />
              <div className="relative flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#ffe3b0]">
                  Sinh học · Lớp 10
                </span>
                <span className="rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-semibold text-[#d6ebfb]">
                  Tài liệu mẫu
                </span>
              </div>
              <div className="relative mt-9">
                <p className="font-hand text-xl text-[#f8cc70]">Chương: Thế giới sống</p>
                <h3 className="mt-1 max-w-[16ch] font-serif text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.01em] sm:text-[2.15rem]">
                  Tế bào: Đơn vị cơ bản của sự sống
                </h3>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-ink-2">
                {["3 bài giảng", "9 câu kiểm tra", "6 trang", "Giọng thầy + bảng phấn"].map((t) => (
                  <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1">{t}</span>
                ))}
              </div>
              <ul className="mt-4 space-y-2.5">
                {[
                  "Khái quát về tế bào và học thuyết tế bào",
                  "So sánh tế bào nhân sơ và tế bào nhân thực",
                  "Màng sinh chất và các hình thức vận chuyển qua màng",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-2">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Gift className="size-3.5 text-accent-hover" aria-hidden />
                  Tặng kèm sau khảo sát
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  Vào học thử
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-ink transition group-hover:translate-x-0.5">
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </span>
              </div>
            </div>
          </Link>

          {/* Tài liệu mẫu 2 */}
          <Link
            href="/thu-vien"
            className="group flex flex-col overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_22px_48px_-34px_rgb(var(--shadow)/0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_32px_60px_-34px_rgb(var(--shadow)/0.5)]"
          >
            <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#713815] via-[#a86222] to-[#dda03c] p-6 text-[#fffaf0] sm:p-7">
              <svg className="pointer-events-none absolute -bottom-16 -right-14 size-64 text-white/10" viewBox="0 0 200 200" fill="none" aria-hidden>
                <path d="M10 150 L190 50" stroke="currentColor" strokeWidth="2" strokeDasharray="4 8" />
                <path d="M10 170 L190 70" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <Gauge className="pointer-events-none absolute -bottom-7 right-5 size-40 text-white/10" aria-hidden />
              <span className="pointer-events-none absolute right-6 top-4 font-serif text-[4.6rem] font-bold italic leading-none text-white/12">
                v = s/t
              </span>
              <div className="relative flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/25 bg-white/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#fff0d4]">
                  Vật lý · Lớp 10
                </span>
                <span className="rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-semibold text-[#f6e3c8]">
                  Tài liệu mẫu
                </span>
              </div>
              <div className="relative mt-9">
                <p className="font-hand text-xl text-[#ffe0a8]">Chương: Động học chất điểm</p>
                <h3 className="mt-1 max-w-[16ch] font-serif text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.01em] sm:text-[2.15rem]">
                  Chuyển động thẳng đều
                </h3>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-ink-2">
                {["Bài giảng 5 bước", "Câu hỏi trắc nghiệm", "4 trang", "Trích dẫn trang"].map((t) => (
                  <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1">{t}</span>
                ))}
              </div>
              <ul className="mt-4 space-y-2.5">
                {[
                  "Định nghĩa chuyển động thẳng đều và công thức v = s / t",
                  "Phương trình chuyển động và đồ thị tọa độ – thời gian",
                  "Các dạng bài tập: tính vận tốc, tìm chỗ gặp nhau, đọc đồ thị",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-2">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-hover">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Gift className="size-3.5 text-accent-hover" aria-hidden />
                  Soạn tự động bằng bộ soạn bài
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  Vào học thử
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-ink transition group-hover:translate-x-0.5">
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Câu hỏi thường gặp ──────────────────────────── */

const FAQS = [
  {
    q: "Vì sao HuscStudy không cần đăng nhập hay đăng ký?",
    a: "HuscStudy tạo hồ sơ học tập ngay từ khảo sát 30 giây: họ tên, em là học sinh hay sinh viên, đang học lớp mấy hoặc năm mấy, ngành gì. Hồ sơ được lưu ngay trong trình duyệt hoặc ứng dụng trên máy của em — không cần email, mật khẩu hay tài khoản. Em vẫn có thể sửa thông tin hoặc làm lại khảo sát bất cứ lúc nào trong trang Cài đặt.",
  },
  {
    q: "Tài liệu của em được xử lý và lưu ở đâu?",
    a: "Bản web trên GitHub Pages và app Android chạy local-first: tệp em tải lên được đọc, soạn bài giảng và lưu hoàn toàn trong trình duyệt/thiết bị của em (IndexedDB), không gửi tệp lên máy chủ nào. Hai tính năng AI (Hỏi thầy và Phân tích nội dung) sẽ thử gọi AI trực tiếp nếu mạng cho phép; khi AI bận hoặc không kết nối được, thầy tự trả lời và phân tích cục bộ ngay trên tài liệu. Khi phát giọng đọc, câu giảng được gửi tới dịch vụ Google TTS để đọc thành tiếng (hoặc Azure nếu em tự cấu hình khi chạy bản máy chủ).",
  },
  {
    q: "Có app Android không, tải ở đâu?",
    a: "Có. App HuscStudy (Android 7.0 trở lên) là vỏ WebView gọn nhẹ mở đúng bản web trên GitHub Pages, hỗ trợ chọn tệp để tải tài liệu lên, nghe thầy giảng và nút Back của điện thoại. Tệp cài đặt HuscStudy.apk được đính kèm tại mục Releases của kho mã nguồn github.com/huuquyen0738/huscstudy (hoặc bấm liên kết Tải app Android ngay trên trang chủ).",
  },
  {
    q: "Mã nguồn ở đâu, em có thể tự chạy không?",
    a: "Toàn bộ mã nguồn mở tại github.com/huuquyen0738/huscstudy. Bản web tĩnh được GitHub Actions tự build và đưa lên GitHub Pages mỗi lần cập nhật; app APK cũng được build tự động. Em có thể clone repo, chạy npm install rồi npm run dev để dùng bản máy chủ đầy đủ. Muốn AI ổn định hơn, thêm khoá như GEMINI_API_KEY hoặc OPENAI_API_KEY trong .env.local khi tự chạy.",
  },
  {
    q: "Thầy Husc nói và viết bảng đồng bộ như thế nào?",
    a: "Mỗi câu giảng được gắn sẵn một ghi chú bảng phấn và một cử chỉ phù hợp. Khi giọng đọc phát đến câu nào, trình duyệt báo đúng thời điểm bắt đầu và tiến độ câu đó: miệng thầy mở khép theo âm tiết, tay thầy chỉ bảng hoặc đặt lên cằm khi đặt câu hỏi, bảng phấn chuyển nội dung và phụ đề tô sáng đúng từ đang đọc.",
  },
  {
    q: "Bài giảng có bịa thêm nội dung ngoài tài liệu không?",
    a: "Phần giải thích và câu hỏi kiểm tra đều lấy từ chính câu chữ trong tài liệu, kèm trích dẫn trang. Khi thầy thêm ví dụ cho dễ hiểu, bảng phấn luôn ghi rõ “Ví dụ minh hoạ” và phần giải thích nói rõ đây là ví dụ thầy tự thêm. Chức năng Hỏi thầy (có AI hỗ trợ) và Phân tích nội dung cũng chỉ dựa trên nội dung tài liệu, kèm số trang và nói rõ nếu không tìm thấy thông tin.",
  },
  {
    q: "Những loại tệp nào được hỗ trợ?",
    a: "HuscStudy nhận PDF có lớp văn bản, DOCX, PPTX và TXT, dung lượng tối đa 20 MB và tối đa 150 trang với PDF. Tệp PDF chỉ có ảnh scan, tệp có mật khẩu hoặc tệp không có chữ sẽ được báo lỗi rõ ràng kèm gợi ý xử lý. Mọi tính năng đều miễn phí, không giới hạn số lượt tải tài liệu.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
            <span className="h-px w-6 bg-brand/50" aria-hidden />
            Câu hỏi thường gặp
          </span>
          <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl">
            Em còn thắc mắc <span className="italic text-brand">điều gì?</span>
          </h2>
          <p className="mt-3 max-w-md text-base leading-relaxed text-ink-2">
            Vài điều em có thể muốn biết trước khi bắt đầu. Còn câu hỏi nào khác, em cứ hỏi thầy
            ngay trong lớp học nhé.
          </p>
          <div className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
              <ShieldCheck className="size-5" aria-hidden />
            </span>
            <div className="text-sm">
              <p className="font-semibold text-ink">Không tài khoản, không mật khẩu</p>
              <p className="text-xs text-muted">Hồ sơ chỉ gồm tên, cấp học, lớp và ngành.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-line bg-surface px-5 py-4 transition-colors open:border-brand/30 open:bg-surface sm:px-6 sm:py-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[0.98rem] font-semibold leading-snug text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition duration-300 group-open:rotate-45 group-open:bg-primary group-open:text-primary-ink">
                  <Plus className="size-4" aria-hidden />
                </span>
              </summary>
              <p className="mt-3 pr-2 text-sm leading-relaxed text-ink-2 sm:pr-8 sm:text-[0.94rem]">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Lời mời cuối trang ──────────────────────────── */

export function FinalCta() {
  return (
    <section className="pb-20 pt-2 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="deep-sky relative overflow-hidden rounded-[36px] px-6 pb-12 pt-11 shadow-[0_44px_90px_-44px_rgb(var(--shadow)/0.7)] sm:px-12 sm:pt-14 lg:px-16 lg:pb-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -right-20 -top-24 size-96 rounded-full bg-accent/30 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 size-80 rounded-full bg-[#7bd3f9]/25 blur-3xl" aria-hidden />

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#ffe3b0]">
              <Sparkles className="size-3.5" aria-hidden />
              Bắt đầu miễn phí
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-[#f6fbff] sm:text-4xl lg:text-[3.1rem]">
              Sẵn sàng biến tài liệu thành{" "}
              <span className="italic text-[#f8cc70]">bài học có thầy?</span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#d3e7f8] sm:text-[1.05rem]">
              Trả lời ba câu hỏi ngắn để thầy biết em là ai. Không cần đăng nhập, không mật khẩu —
              thầy tặng sẵn hai tài liệu mẫu để em học thử ngay.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/bat-dau"
                className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-accent px-7 text-base font-semibold text-accent-ink shadow-[0_18px_34px_-18px_rgba(0,0,0,0.6)] transition hover:bg-accent-hover active:scale-[0.98]"
              >
                Bắt đầu khảo sát 30 giây
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              <span className="inline-flex items-center gap-2 text-sm text-[#b9d8f0]">
                <BookOpen className="size-4" aria-hidden />
                Đã có hồ sơ?{" "}
                <Link href="/thu-vien" className="font-semibold text-[#f6fbff] underline decoration-white/40 underline-offset-4 hover:decoration-white">
                  Vào lớp học
                </Link>
              </span>
            </div>
          </div>

          <Teacher
            decorative
            speaking={false}
            gesture="wave"
            className="pointer-events-none absolute -bottom-2 right-8 z-10 hidden h-[96%] w-auto drop-shadow-[0_22px_28px_rgba(0,0,0,0.35)] lg:block"
          />
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Chân trang ──────────────────────────── */

const FOOTER_COLS: { title: string; links: { label: string; href: string; icon?: typeof Smartphone }[] }[] = [
  {
    title: "Học tập",
    links: [
      { label: "Thư viện tài liệu", href: "/thu-vien" },
      { label: "Ôn tập hôm nay", href: "/on-tap" },
      { label: "Tiến độ học tập", href: "/tien-do" },
      { label: "Cài đặt & hồ sơ", href: "/cai-dat" },
    ],
  },
  {
    title: "Bắt đầu",
    links: [
      { label: "Khảo sát 30 giây", href: "/bat-dau" },
      { label: "Tải tài liệu lên", href: "/thu-vien" },
      { label: "Thư viện mẫu", href: "/#thu-vien-mau" },
    ],
  },
  {
    title: "Khám phá",
    links: [
      { label: "Cách hoạt động", href: "/#cach-hoat-dong" },
      { label: "Xem thầy giảng thử", href: "/#xem-thu" },
      { label: "Tính năng", href: "/#tinh-nang" },
      { label: "Câu hỏi thường gặp", href: "/#faq" },
    ],
  },
  {
    title: "Tải về & mã nguồn",
    links: [
      { label: "Tải app Android (APK)", href: APK_URL, icon: Smartphone },
      { label: "Mã nguồn GitHub", href: REPO_URL, icon: Github },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.15fr]">
          <div className="md:col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-2">
              Gia sư tài liệu thông minh cho học sinh và sinh viên Việt Nam. Tải tài liệu lên —
              thầy soạn bài giảng, kèm bảng phấn, câu hỏi và lịch ôn tập.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {["PDF", "DOCX", "PPTX", "TXT"].map((f) => (
                <span key={f} className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-bold tracking-wide text-ink-2">
                  {f}
                </span>
              ))}
            </div>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => {
                  const Icon = link.icon;
                  const external = /^https?:\/\//.test(link.href);
                  const className =
                    "inline-flex items-start gap-1.5 text-left text-sm text-ink-2 transition hover:text-brand";
                  return (
                    <li key={link.label}>
                      {external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={className}
                        >
                          {Icon ? <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden /> : null}
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className={className}>
                          {link.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© 2026 HuscStudy • Học hiểu, không học vẹt.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" aria-hidden />
            Dữ liệu lưu cục bộ trên máy của em • Không cần tài khoản
          </p>
        </div>
      </div>
    </footer>
  );
}
