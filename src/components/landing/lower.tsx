import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Dna,
  Gauge,
  Github,
  Gift,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Teacher } from "@/components/teacher";
import { APK_URL, REPO_URL } from "@/lib/site-links";

/* ──────────────────────────── Thư viện mẫu ──────────────────────────── */

const SAMPLES = [
  {
    subject: "Sinh học · Lớp 10",
    chapter: "Chương: Thế giới sống",
    title: "Tế bào: Đơn vị cơ bản của sự sống",
    tags: ["Sinh học 10", "3 bài giảng", "6 trang"],
    items: [
      "Khái quát về tế bào và học thuyết tế bào",
      "So sánh tế bào nhân sơ và tế bào nhân thực",
      "Màng sinh chất và các hình thức vận chuyển qua màng",
    ],
    band: "bg-gradient-to-br from-[#0b3f6b] via-[#0e5a94] to-[#2b8fd0] text-[#f6fbff]",
    chip: "text-[#ffe3b0] border-white/20 bg-white/10",
    hand: "text-[#f8cc70]",
    icon: Dna,
    dot: "bg-brand-soft text-brand",
  },
  {
    subject: "Vật lý · Lớp 10",
    chapter: "Chương: Động học chất điểm",
    title: "Chuyển động thẳng đều",
    tags: ["Vật lý 10", "Bài giảng 5 bước", "4 trang"],
    items: [
      "Định nghĩa chuyển động thẳng đều và công thức v = s / t",
      "Phương trình chuyển động và đồ thị toạ độ – thời gian",
      "Các dạng bài tập: tính vận tốc, tìm chỗ gặp nhau, đọc đồ thị",
    ],
    band: "bg-gradient-to-br from-[#713815] via-[#a86222] to-[#dda03c] text-[#fffaf0]",
    chip: "text-[#fff0d4] border-white/25 bg-white/12",
    hand: "text-[#ffe0a8]",
    icon: Gauge,
    dot: "bg-accent-soft text-accent-hover",
  },
] as const;

export function SampleLibrarySection() {
  return (
    <section
      id="thu-vien-mau"
      className="relative scroll-mt-24 border-y border-line/60 bg-surface/35 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
              <span className="h-px w-6 bg-brand/50" aria-hidden />
              Thư viện mẫu
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.14] tracking-[-0.02em] text-ink sm:text-4xl">
              Học thử ngay với hai tài liệu{" "}
              <span className="italic text-brand">soạn sẵn.</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-2">
              Hoàn tất khảo sát 30 giây, EduFlow tặng kèm hai khóa học mẫu này để em xem thầy giảng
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

        <div className="mt-9 grid gap-5 md:grid-cols-2">
          {SAMPLES.map((sample) => (
            <Link
              key={sample.title}
              href="/thu-vien"
              className="glass-card group flex flex-col overflow-hidden rounded-[28px] transition-transform duration-300 hover:-translate-y-1"
            >
              <div className={`relative overflow-hidden p-5 sm:p-6 ${sample.band}`}>
                <sample.icon
                  className="pointer-events-none absolute -bottom-6 -right-4 size-36 text-white/10"
                  aria-hidden
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${sample.chip}`}
                  >
                    {sample.subject}
                  </span>
                  <span className="rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-semibold text-white/85">
                    Tài liệu mẫu
                  </span>
                </div>
                <div className="relative mt-6">
                  <p className={`font-hand text-lg ${sample.hand}`}>{sample.chapter}</p>
                  <h3 className="mt-1 max-w-[18ch] font-serif text-[1.55rem] font-semibold leading-[1.15] tracking-[-0.01em] sm:text-[1.75rem]">
                    {sample.title}
                  </h3>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-ink-2">
                  {sample.tags.map((t) => (
                    <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1">
                      {t}
                    </span>
                  ))}
                </div>
                <ul className="mt-4 space-y-2">
                  {sample.items.map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-2">
                      <span
                        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${sample.dot}`}
                      >
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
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
          ))}
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Câu hỏi thường gặp ──────────────────────────── */

const FAQS = [
  {
    q: "Vì sao EduFlow không cần đăng nhập hay đăng ký?",
    a: "EduFlow tạo hồ sơ học tập ngay từ khảo sát 30 giây: họ tên, em là học sinh hay sinh viên, lớp hoặc năm học và ngành học. Hồ sơ được lưu ngay trong trình duyệt hoặc ứng dụng trên máy của em — không cần email, mật khẩu hay tài khoản. Em có thể sửa thông tin hoặc làm lại khảo sát bất cứ lúc nào trong trang Cài đặt.",
  },
  {
    q: "Tài liệu của em được xử lý và lưu ở đâu?",
    a: "Bản web trên GitHub Pages và app Android chạy local-first: tệp em tải lên được đọc, soạn bài giảng và lưu ngay trong trình duyệt/thiết bị (IndexedDB), không gửi tệp lên máy chủ nào. Hai tính năng AI (Hỏi thầy và Phân tích nội dung) thử gọi trực tiếp nếu mạng cho phép; khi AI bận, EduFlow tự trả lời và phân tích cục bộ trên tài liệu. Giọng đọc mặc định dùng Google TTS (hoặc nhà cung cấp neural như Azure, Google Cloud, OpenAI, ElevenLabs, FPT.AI nếu thầy cấu hình trên máy chủ hoặc em nhập khoá riêng trong Cài đặt).",
  },
  {
    q: "Có app Android không, tải ở đâu?",
    a: "Có. App EduFlow (Android 7.0 trở lên) là vỏ WebView gọn nhẹ mở bản web trên GitHub Pages, hỗ trợ chọn tệp để tải tài liệu lên, nghe thầy giảng và nút Back của điện thoại. Tệp cài đặt HuscStudy.apk (giữ tên tệp cũ cho tiện cập nhật) được đính kèm tại mục Releases của kho mã nguồn github.com/huuquyen0738/huscstudy, hoặc bấm liên kết “Tải app Android (APK)” ngay trên trang chủ.",
  },
  {
    q: "Bài giảng có bịa thêm nội dung ngoài tài liệu không?",
    a: "Không. Phần giải thích, câu hỏi kiểm tra và hỏi đáp đều lấy từ chính câu chữ trong tài liệu, kèm trích dẫn số trang. Khi thầy thêm ví dụ cho dễ hiểu, bảng phấn luôn ghi rõ “Ví dụ minh hoạ” hoặc “Thầy tự thêm”. EduFlow nhận PDF có lớp văn bản, DOCX, PPTX và TXT — tối đa 20 MB, PDF tối đa 150 trang; tệp scan hoặc có mật khẩu sẽ được báo lỗi rõ ràng kèm gợi ý xử lý.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-9 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
            <span className="h-px w-6 bg-brand/50" aria-hidden />
            Câu hỏi thường gặp
          </span>
          <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.14] tracking-[-0.02em] text-ink sm:text-4xl">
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
              <p className="text-xs text-muted">Miễn phí · Không giới hạn lượt tải tài liệu.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {FAQS.map((item) => (
            <details key={item.q} className="glass-card group rounded-2xl px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[0.97rem] font-semibold leading-snug text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition duration-300 group-open:rotate-45 group-open:bg-primary group-open:text-primary-ink">
                  <Plus className="size-4" aria-hidden />
                </span>
              </summary>
              <p className="mt-3 pr-2 text-sm leading-relaxed text-ink-2 sm:pr-8">{item.a}</p>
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
    <section className="pb-16 pt-2 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="glass-panel relative overflow-hidden rounded-[32px] px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-brand/12 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-28 left-1/3 size-72 rounded-full bg-accent/12 blur-3xl"
            aria-hidden
          />

          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              <Sparkles className="size-3.5" aria-hidden />
              Bắt đầu miễn phí
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[2.6rem]">
              Biến tài liệu tiếp theo thành{" "}
              <span className="italic text-brand">lộ trình của em.</span>
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-2">
              Trả lời ba câu hỏi ngắn để thầy biết em là ai. Không cần đăng nhập, không mật khẩu —
              EduFlow tặng sẵn hai tài liệu mẫu để em học thử ngay.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/bat-dau"
                className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-primary px-7 text-base font-semibold text-primary-ink shadow-[0_20px_36px_-18px_rgba(9,86,158,0.85)] transition hover:bg-primary-hover active:scale-[0.98]"
              >
                Bắt đầu khảo sát 30 giây
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
                Đã có hồ sơ?
                <Link
                  href="/thu-vien"
                  className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 transition hover:decoration-brand"
                >
                  Vào lớp học
                </Link>
              </span>
            </div>
          </div>

          <Teacher
            decorative
            speaking={false}
            gesture="wave"
            className="pointer-events-none absolute -bottom-2 right-6 z-10 hidden h-[92%] w-auto drop-shadow-[0_20px_26px_rgba(9,60,110,0.22)] lg:block"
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
    title: "Khám phá",
    links: [
      { label: "Cách hoạt động", href: "/#cach-hoat-dong" },
      { label: "Xem giảng thử", href: "/#xem-thu" },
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
    <footer className="glass-surface border-t border-line/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-9 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-2">
              Biến tài liệu dài dòng thành một lộ trình học ngắn gọn — có thầy đồng hành, kèm kiểm
              tra và lịch ôn tập nhắc đúng lúc.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {["PDF", "DOCX", "PPTX", "TXT"].map((f) => (
                <span
                  key={f}
                  className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-bold tracking-wide text-ink-2"
                >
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

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© 2026 EduFlow • Học hiểu, không học vẹt.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" aria-hidden />
            Dữ liệu lưu cục bộ trên máy của em • Không cần tài khoản
          </p>
        </div>
      </div>
    </footer>
  );
}
