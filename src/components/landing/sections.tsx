import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ListOrdered,
  MessageCircleQuestion,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";
import { TeacherDemo } from "./teacher-demo";

/* ──────────────────────────── Tiêu đề mục ──────────────────────────── */

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <span className="section-eyebrow">{eyebrow}</span>
      <h2 className="mt-4 font-serif text-[2rem] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[2.55rem]">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-base leading-relaxed text-ink-2">{description}</p>
      ) : null}
    </div>
  );
}

/* ──────────────────────────── Cách hoạt động ──────────────────────────── */

export function HowItWorks() {
  const steps: {
    n: string;
    icon: LucideIcon;
    title: string;
    text: string;
    tone: string;
  }[] = [
    {
      n: "01",
      icon: UploadCloud,
      title: "Tải tài liệu",
      text: "Kéo thả PDF, DOCX, PPTX hoặc TXT. EduFlow đọc từng trang.",
      tone: "tile-vibrant tile-amber",
    },
    {
      n: "02",
      icon: Sparkles,
      title: "Nhận lộ trình 5 bước",
      text: "Mở đầu, giảng giải, ví dụ, hỏi nhanh, tóm tắt — bám tài liệu và trích số trang.",
      tone: "tile-vibrant tile-violet",
    },
    {
      n: "03",
      icon: BookOpen,
      title: "Học và nhớ lâu",
      text: "Nghe thầy Minh hoặc cô My giảng, làm 3 câu kiểm tra, ôn lại sau 1 · 3 · 7 ngày.",
      tone: "tile-vibrant tile-teal",
    },
  ];

  return (
    <section id="cach-hoat-dong" className="relative scroll-mt-24 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cách hoạt động"
          title={
            <>
              Ba bước, một{" "}
              <span className="italic text-brand">lộ trình liền mạch.</span>
            </>
          }
          description="Đưa tài liệu, nhận bài giảng, học và ôn ngay."
        />

        <ol className="mt-9 grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.n}
              className="glass-card flex flex-col rounded-[26px] p-5 transition-transform duration-300 hover:-translate-y-0.5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className={`flex size-11 items-center justify-center rounded-2xl ${step.tone}`}>
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-serif text-sm font-semibold italic text-muted/70">{step.n}</span>
              </div>
              <h3 className="mt-4 font-serif text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[0.94rem] leading-relaxed text-ink-2">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ──────────────────────────── Xem thầy giảng thử ──────────────────────────── */

export function DemoSection() {
  const points = [
    "Bảng phấn đổi theo từng ý, ghi rõ ví dụ thêm.",
    "Phụ đề tô sáng đúng từ đang đọc.",
    "Đổi Thầy Minh / Cô My tuỳ ý.",
  ];
  return (
    <section
      id="xem-thu"
      className="relative scroll-mt-24 border-y border-white/45 bg-white/25 py-14 backdrop-blur-[2px] dark:border-white/10 dark:bg-white/[0.035] sm:py-20"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-9 px-4 sm:px-6 lg:grid-cols-[0.86fr_1.14fr] lg:gap-12 lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Xem giảng thử"
            title={
              <>
                Giảng đến đâu,{" "}
                <span className="italic text-brand">bảng phấn theo đến đó.</span>
              </>
            }
            description="Giọng đọc, cử chỉ, bảng phấn và phụ đề cùng nhịp theo từng câu."
          />
          <ul className="mt-5 space-y-2.5">
            {points.map((p) => (
              <li
                key={p}
                className="flex items-start gap-2.5 text-[0.95rem] leading-relaxed text-ink-2"
              >
                <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-brand" aria-hidden />
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/thu-vien"
              className="btn-vibrant inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold transition active:scale-[0.98]"
            >
              Vào lớp học thật
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <span className="text-sm text-muted">Không cần tải gì — dùng tài liệu mẫu.</span>
          </div>
        </div>

        <div className="relative">
          <TeacherDemo />
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Tính năng ──────────────────────────── */

function FeatureCard({
  icon: Icon,
  title,
  children,
  visual,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  visual?: React.ReactNode;
  tone: string;
}) {
  return (
    <article className="glass-card group flex flex-col rounded-[26px] p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="font-serif text-[1.18rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
          {title}
        </h3>
      </div>
      <p className="mt-2.5 text-[0.93rem] leading-relaxed text-ink-2">{children}</p>
      {visual ? <div className="mt-4">{visual}</div> : null}
    </article>
  );
}

export function FeaturesSection() {
  const phases = ["Mở đầu", "Giảng giải", "Ví dụ", "Hỏi nhanh", "Tóm tắt"];
  return (
    <section id="tinh-nang" className="relative scroll-mt-24 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Tính năng"
          title={
            <>
              Gọn nhưng đủ để{" "}
              <span className="italic text-brand">hiểu bài ngay.</span>
            </>
          }
          description="Học, hỏi, kiểm tra và ôn đúng lúc — trong một lộ trình."
        />

        <div className="mt-9 grid gap-4 md:grid-cols-2">
          <FeatureCard
            icon={ListOrdered}
            title="Lộ trình 5 bước"
            tone="tile-vibrant tile-sky"
            visual={
              <ol className="flex flex-wrap items-center gap-1.5">
                {phases.map((phase, i) => (
                  <li key={phase}>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-2.5 py-1.5 text-xs font-semibold text-ink-2 dark:bg-surface-2/80">
                      <span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-ink">
                        {i + 1}
                      </span>
                      {phase}
                    </span>
                  </li>
                ))}
              </ol>
            }
          >
            Mở đầu, giảng giải, ví dụ, hỏi nhanh rồi tóm tắt. Chỉ dạy điều có trong tài liệu,
            trích rõ số trang.
          </FeatureCard>

          <FeatureCard
            icon={MessageCircleQuestion}
            title="Hỏi đáp bằng AI"
            tone="tile-vibrant tile-violet"
            visual={
              <div className="space-y-2 text-xs">
                <p className="ml-auto w-fit max-w-[92%] rounded-2xl rounded-br-md bg-primary px-3 py-2 font-medium text-primary-ink">
                  Tế bào nhân sơ là gì ạ?
                </p>
                <p className="w-fit max-w-[95%] rounded-2xl rounded-bl-md border border-line bg-surface-2 px-3 py-2 leading-relaxed text-ink-2">
                  Theo tài liệu (trang 3): tế bào nhân sơ nhỏ, chưa có màng nhân…
                </p>
              </div>
            }
          >
            Gõ thắc mắc khi đang học. Câu trả lời bám tài liệu, kèm số trang — không bịa ngoài.
          </FeatureCard>

          <FeatureCard
            icon={SlidersHorizontal}
            title="Ba mức độ vừa sức"
            tone="tile-vibrant tile-teal"
            visual={
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-2 p-1.5 text-center text-[11px] font-semibold">
                <span className="rounded-lg px-1 py-1.5 text-muted">Dễ hơn</span>
                <span className="rounded-lg bg-primary px-1 py-1.5 text-primary-ink shadow-sm">
                  Bình thường
                </span>
                <span className="rounded-lg px-1 py-1.5 text-muted">Sâu hơn</span>
              </div>
            }
          >
            Chọn nhịp học: nhẹ hơn khi mới bắt đầu, sâu hơn khi đã nắm chắc.
          </FeatureCard>

          <FeatureCard
            icon={Repeat}
            title="Kiểm tra & ôn tập"
            tone="tile-vibrant tile-amber"
            visual={
              <div className="flex items-center justify-between rounded-xl bg-surface/80 px-3 py-2.5 dark:bg-surface-2/80">
                {[
                  { d: "1", label: "ngày" },
                  { d: "3", label: "ngày" },
                  { d: "7", label: "ngày" },
                ].map((n, i) => (
                  <div key={n.d} className="flex flex-1 items-center justify-center gap-1.5">
                    <span className="flex flex-col items-center">
                      <span className="font-serif text-lg font-bold leading-none text-ink">{n.d}</span>
                      <span className="mt-0.5 text-[10px] font-medium text-muted">{n.label}</span>
                    </span>
                    {i < 2 ? <ArrowRight className="size-3.5 text-accent-hover" aria-hidden /> : null}
                  </div>
                ))}
              </div>
            }
          >
            3 câu kiểm tra giải thích ngay. Câu sai được nhắc ôn sau 1, 3 và 7 ngày.
          </FeatureCard>
        </div>

        <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-relaxed text-muted">
          Kèm ghi chú, tiến độ, giọng đọc tự nhiên và dữ liệu lưu trên thiết bị.
        </p>
      </div>
    </section>
  );
}
