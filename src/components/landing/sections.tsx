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
      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
        <span className="h-px w-6 bg-brand/50" aria-hidden />
        {eyebrow}
      </span>
      <h2 className="mt-4 font-serif text-3xl font-semibold leading-[1.14] tracking-[-0.02em] text-ink sm:text-4xl">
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
      title: "Tải tài liệu lên",
      text: "Kéo thả một tệp PDF, DOCX, PPTX hoặc TXT. EduFlow đọc từng trang, tách ý và nói rõ nếu tệp không đủ chữ để dạy.",
      tone: "bg-terra-soft text-terra",
    },
    {
      n: "02",
      icon: Sparkles,
      title: "Nhận lộ trình 5 bước",
      text: "Mở đầu, giảng giải, ví dụ, câu hỏi rồi tóm tắt — mọi ý đều bám sát tài liệu của em và trích rõ số trang.",
      tone: "bg-brand-soft text-brand",
    },
    {
      n: "03",
      icon: BookOpen,
      title: "Học, kiểm tra, ôn lại",
      text: "Nghe thầy Minh hoặc cô My giảng kèm bảng phấn, làm 3 câu kiểm tra có giải thích và để EduFlow nhắc ôn sau 1 · 3 · 7 ngày.",
      tone: "bg-accent-soft text-accent-hover",
    },
  ];

  return (
    <section id="cach-hoat-dong" className="relative scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cách hoạt động"
          title={
            <>
              Ba bước, một{" "}
              <span className="italic text-brand">lộ trình liền mạch.</span>
            </>
          }
          description="Em không cần soạn đề cương hay tự tóm tắt. Đưa tài liệu cho EduFlow — phần còn lại để thầy lo."
        />

        <ol className="mt-11 grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.n}
              className="glass-card flex flex-col rounded-[26px] p-6 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className={`flex size-11 items-center justify-center rounded-2xl ${step.tone}`}>
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-serif text-sm font-semibold italic text-muted/70">{step.n}</span>
              </div>
              <h3 className="mt-5 font-serif text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[0.93rem] leading-relaxed text-ink-2">{step.text}</p>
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
    "Bảng phấn đổi nội dung theo từng ý, ghi rõ khi thầy thêm ví dụ minh hoạ.",
    "Phụ đề tô sáng đúng từ đang đọc — nhìn là theo kịp bài giảng.",
    "Thử đổi giữa Thầy Minh và Cô My để xem cả nhân vật lẫn giọng đọc thay đổi.",
  ];
  return (
    <section
      id="xem-thu"
      className="relative scroll-mt-20 border-y border-line/60 bg-surface/35 py-16 sm:py-24"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12 lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Xem giảng thử"
            title={
              <>
                Thầy đọc đến đâu, bảng phấn và phụ đề{" "}
                <span className="italic text-brand">theo đến đó.</span>
              </>
            }
            description="Không chỉ đọc lại văn bản: giọng đọc, cử chỉ, bảng phấn và phụ đề cùng tiến theo từng câu giảng."
          />
          <ul className="mt-6 space-y-3">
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
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/thu-vien"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9,86,158,0.9)] transition hover:bg-primary-hover active:scale-[0.98]"
            >
              Vào lớp học thật
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <span className="text-sm text-muted">Tài liệu mẫu soạn sẵn — không cần tải gì.</span>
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
  tone = "surface",
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  visual?: React.ReactNode;
  tone?: "surface" | "mint" | "cream";
}) {
  return (
    <article
      className={`glass-card group flex flex-col rounded-[26px] p-6 ${
        tone === "mint" ? "glass-tone-mint" : tone === "cream" ? "glass-tone-cream" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-brand shadow-sm dark:bg-surface-2">
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="font-serif text-[1.22rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
          {title}
        </h3>
      </div>
      <p className="mt-3 text-[0.93rem] leading-relaxed text-ink-2">{children}</p>
      {visual ? <div className="mt-5">{visual}</div> : null}
    </article>
  );
}

export function FeaturesSection() {
  const phases = ["Mở đầu", "Giảng giải", "Ví dụ", "Dừng suy nghĩ", "Tóm tắt"];
  return (
    <section id="tinh-nang" className="relative scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Tính năng"
          title={
            <>
              Gọn gàng, nhưng đủ để{" "}
              <span className="italic text-brand">hiểu bài ngay tại lớp.</span>
            </>
          }
          description="Từ đọc tài liệu, giảng giải, kiểm tra đến nhắc ôn đúng lúc — tất cả trong một lộ trình."
        />

        <div className="mt-11 grid gap-4 md:grid-cols-2">
          <FeatureCard
            icon={ListOrdered}
            title="Lộ trình 5 bước, bám sát tài liệu"
            tone="mint"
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
            Mỗi bài đi từ gợi tò mò, giảng từng ý, lấy ví dụ, dừng hỏi em một câu rồi chốt ý chính.
            EduFlow chỉ dạy điều có trong tài liệu và trích rõ số trang.
          </FeatureCard>

          <FeatureCard
            icon={MessageCircleQuestion}
            title="Hỏi đáp & phân tích bằng AI"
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
            Gõ bất kỳ thắc mắc nào khi đang học, hoặc xem phân tích tổng quan, chủ đề và thuật ngữ.
            Câu trả lời luôn bám tài liệu của em, kèm số trang — không bịa ngoài tài liệu.
          </FeatureCard>

          <FeatureCard
            icon={SlidersHorizontal}
            title="Ba mức độ vừa sức"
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
            Cùng một tài liệu nhưng em chọn được nhịp học: lược bớt ý phụ khi mới bắt đầu, hoặc đào
            sâu thêm khi đã nắm chắc.
          </FeatureCard>

          <FeatureCard
            icon={Repeat}
            title="Kiểm tra & ôn tập 1 · 3 · 7 ngày"
            tone="cream"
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
            Ba câu hỏi kiểm tra ngay sau bài giảng, giải thích tức thì. Câu nào sai, EduFlow tự nhắc em
            ôn lại sau 1, 3 rồi 7 ngày để nhớ lâu.
          </FeatureCard>
        </div>

        <p className="mx-auto mt-7 max-w-2xl text-center text-xs leading-relaxed text-muted">
          Kèm ghi chú gắn câu giảng, tiến độ học mỗi ngày, giọng đọc tự nhiên tuỳ chọn và dữ liệu lưu
          ngay trên thiết bị của em.
        </p>
      </div>
    </section>
  );
}
