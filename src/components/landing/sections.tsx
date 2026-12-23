import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Hand,
  ListOrdered,
  MessageCircleQuestion,
  Presentation,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Sparkles,
  UploadCloud,
  Captions,
  Sparkle,
  type LucideIcon,
} from "lucide-react";
import { TeacherDemo } from "./teacher-demo";

/* ──────────────────────────── Dải cam kết ──────────────────────────── */

export function TrustStrip() {
  const items: { big: string; unit: string; text: string; icon: LucideIcon }[] = [
    { big: "4", unit: "định dạng", text: "PDF · DOCX · PPTX · TXT", icon: FileText },
    { big: "5", unit: "bước lên lớp", text: "Mở đầu → Giảng → Ví dụ → Hỏi → Tóm tắt", icon: ListOrdered },
    { big: "3", unit: "mức độ học", text: "Dễ hơn · Bình thường · Sâu hơn", icon: SlidersHorizontal },
    { big: "0", unit: "tài khoản", text: "Khảo sát 30 giây là vào lớp", icon: ShieldCheck },
  ];
  return (
    <section className="border-y border-line bg-surface/60" aria-label="HuscStudy làm được gì">
      <div className="mx-auto grid max-w-7xl grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        {items.map((item) => (
          <div
            key={item.unit}
            className="flex items-center gap-3.5 border-b border-line px-4 py-6 last:border-b-0 sm:gap-4 sm:px-7 lg:border-b-0 lg:px-8"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <item.icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="flex items-baseline gap-1.5">
                <span className="font-serif text-3xl font-semibold leading-none text-ink">{item.big}</span>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">{item.unit}</span>
              </p>
              <p className="mt-1.5 text-xs leading-snug text-muted sm:text-[13px]">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ──────────────────────────── Cách hoạt động ──────────────────────────── */

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  light = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
  light?: boolean;
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <span
        className={
          light
            ? "inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#f8cc70]"
            : "inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand"
        }
      >
        <span className={light ? "h-px w-6 bg-[#f8cc70]/70" : "h-px w-6 bg-brand/50"} aria-hidden />
        {eyebrow}
      </span>
      <h2
        className={
          light
            ? "mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-[#f6fbff] sm:text-4xl lg:text-[2.85rem]"
            : "mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.7rem]"
        }
      >
        {title}
      </h2>
      {description ? (
        <p
          className={
            light
              ? "mt-4 text-base leading-relaxed text-[#d3e7f8] sm:text-[1.05rem]"
              : "mt-4 text-base leading-relaxed text-ink-2 sm:text-[1.05rem]"
          }
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    {
      n: "01",
      icon: UploadCloud,
      title: "Tải tài liệu của em lên",
      text: "Kéo thả một tệp PDF, DOCX, PPTX hoặc TXT. Thầy đọc từng trang, tách ý và kiểm tra xem tài liệu có đủ chữ để dạy không. File có mật khẩu hay ảnh scan sẽ được báo rõ ngay, không treo vô cớ.",
      chip: "Đọc và kiểm tra trong vài giây",
      tone: "bg-terra-soft text-terra",
    },
    {
      n: "02",
      icon: Sparkles,
      title: "Thầy soạn bài giảng 5 bước",
      text: "Mỗi bài có mở đầu gây tò mò, phần giải thích bám sát từng ý trong tài liệu, ví dụ minh hoạ ghi rõ “Thầy tự thêm”, một câu hỏi để em ngẫm và 3 ý chính để nhớ.",
      chip: "Luôn trích số trang nguồn",
      tone: "bg-brand-soft text-brand",
    },
    {
      n: "03",
      icon: BookOpen,
      title: "Học – kiểm tra – ôn tập",
      text: "Nghe thầy giảng với bảng phấn và phụ đề chạy chữ, làm 3 câu kiểm tra có giải thích tức thì. Câu nào sai, thầy tự nhắc em ôn lại sau 1, 3 rồi 7 ngày.",
      chip: "Nhớ lâu, khỏi học dồn",
      tone: "bg-accent-soft text-accent-hover",
    },
  ];

  return (
    <section id="cach-hoat-dong" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cách hoạt động"
          title={
            <>
              Từ một tệp tài liệu đến buổi học trọn vẹn,{" "}
              <span className="italic text-brand">chỉ trong vài phút.</span>
            </>
          }
          description="Em không cần soạn đề cương, không cần tự tóm tắt. Đưa tài liệu cho thầy — phần còn lại thầy lo."
        />

        <div className="mt-12 grid gap-5 md:grid-cols-3 lg:gap-6">
          {steps.map((step, i) => (
            <article
              key={step.n}
              className="group relative flex flex-col overflow-hidden rounded-[26px] border border-line bg-surface p-6 shadow-[0_18px_40px_-32px_rgb(var(--shadow)/0.4)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_28px_50px_-30px_rgb(var(--shadow)/0.45)] sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span className={`flex size-12 items-center justify-center rounded-2xl ${step.tone}`}>
                  <step.icon className="size-5.5" aria-hidden />
                </span>
                <span className="font-serif text-4xl font-semibold italic leading-none text-line-strong/80 transition group-hover:text-brand/30">
                  {step.n}
                </span>
              </div>
              <h3 className="mt-6 font-serif text-[1.4rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[0.95rem] leading-relaxed text-ink-2">{step.text}</p>
              <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-xs font-semibold text-ink-2">
                <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
                {step.chip}
                {i < steps.length - 1 ? (
                  <ArrowRight className="ml-auto size-4 text-muted/70" aria-hidden />
                ) : (
                  <Sparkle className="ml-auto size-4 text-accent" aria-hidden />
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── Xem thầy giảng thử ──────────────────────────── */

export function DemoSection() {
  const points = [
    "Miệng thầy mở khép theo từng âm tiết, gật đầu nhẹ khi đang giảng",
    "Bảng phấn đổi nội dung theo từng ý: gạch đầu dòng, từ khoá, ví dụ, câu hỏi",
    "Từ đang đọc được tô sáng ngay trên phụ đề, em nhìn là theo kịp",
    "Cử chỉ tay thay đổi theo hoạt động: chào, chỉ bảng, đặt câu hỏi",
  ];
  return (
    <section id="xem-thu" className="deep-sky relative scroll-mt-16 overflow-hidden py-20 sm:py-28">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute -left-24 top-10 size-80 rounded-full bg-accent/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 right-0 size-96 rounded-full bg-[#7bd3f9]/25 blur-3xl" aria-hidden />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:px-8">
        <div>
          <SectionHeading
            light
            align="left"
            eyebrow="Xem thầy giảng thử"
            title={
              <>
                Thầy nói đến đâu, bảng phấn và phụ đề{" "}
                <span className="italic text-[#f8cc70]">theo đến đó.</span>
              </>
            }
            description="HuscStudy không chỉ đọc văn bản. Cả lớp học là một cảnh diễn đồng bộ: giọng đọc, khuôn mặt, cử chỉ, bảng phấn và phụ đề cùng tiến theo từng câu."
          />
          <ul className="mt-7 space-y-3.5">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[0.95rem] leading-relaxed text-[#e3f2fd] sm:text-base">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#f8cc70]" aria-hidden />
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/thu-vien"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#f6fbff] px-6 text-sm font-semibold text-[#0a3c66] shadow-[0_16px_30px_-18px_rgba(0,0,0,0.6)] transition hover:bg-white active:scale-[0.98]"
            >
              Vào lớp học thật
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <span className="text-sm text-[#b9d8f0]">Tài liệu mẫu đã soạn sẵn — không cần tải gì.</span>
          </div>
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute -inset-3 rounded-[34px] border border-white/10" aria-hidden />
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
  className,
  tone = "surface",
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  visual?: React.ReactNode;
  className?: string;
  tone?: "surface" | "mint" | "cream";
}) {
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-[26px] border border-line p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_24px_46px_-34px_rgb(var(--shadow)/0.45)] ${
        tone === "mint" ? "bg-brand-soft" : tone === "cream" ? "bg-accent-soft" : "bg-surface"
      } ${className ?? ""}`}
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
    <section id="tinh-nang" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Tính năng"
          title={
            <>
              Mọi thứ em cần để <span className="italic text-brand">hiểu bài ngay tại lớp.</span>
            </>
          }
          description="Không phải một chatbot trả lời vu vơ, mà là cả một quy trình học đi từ đọc tài liệu, giảng giải, kiểm tra đến nhắc ôn đúng lúc."
        />

        <div className="mt-12 grid gap-4 md:grid-cols-6 sm:gap-5">
          <FeatureCard
            icon={Presentation}
            title="Thầy nói và viết bảng cùng lúc"
            tone="mint"
            className="md:col-span-3"
            visual={
              <div className="flex flex-wrap gap-2">
                {[
                  { icon: Smile, label: "Miệng mở khép" },
                  { icon: Hand, label: "Cử chỉ tay" },
                  { icon: Presentation, label: "Bảng phấn động" },
                  { icon: Captions, label: "Phụ đề tô sáng" },
                ].map((x) => (
                  <span
                    key={x.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-surface/80 px-3 py-1.5 text-xs font-semibold text-ink-2 dark:bg-surface-2/80"
                  >
                    <x.icon className="size-3.5 text-brand" aria-hidden />
                    {x.label}
                  </span>
                ))}
              </div>
            }
          >
            Giọng đọc, khuôn mặt thầy, cử chỉ tay, nội dung bảng phấn và phụ đề cùng chạy theo
            từng câu giảng. Em vừa nghe, vừa nhìn — hiểu nhanh hơn chỉ đọc chữ.
          </FeatureCard>

          <FeatureCard
            icon={ListOrdered}
            title="Bài giảng 5 bước chuẩn sư phạm"
            className="md:col-span-3"
            visual={
              <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
                {phases.map((phase, i) => (
                  <li key={phase} className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-ink-2">
                      <span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-ink">
                        {i + 1}
                      </span>
                      {phase}
                    </span>
                    {i < phases.length - 1 ? <span className="h-px w-2 bg-line-strong" aria-hidden /> : null}
                  </li>
                ))}
              </ol>
            }
          >
            Mỗi bài luôn đi theo một nhịp quen thuộc: gợi tò mò, giảng từng ý, lấy ví dụ, dừng lại
            hỏi em một câu, rồi chốt 3 ý chính và chuyển bài.
          </FeatureCard>

          <FeatureCard
            icon={SlidersHorizontal}
            title="Ba mức độ vừa sức"
            className="md:col-span-2"
            visual={
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-2 p-1.5 text-center text-[11px] font-semibold">
                <span className="rounded-lg px-1 py-1.5 text-muted">Dễ hơn</span>
                <span className="rounded-lg bg-primary px-1 py-1.5 text-primary-ink shadow-sm">Bình thường</span>
                <span className="rounded-lg px-1 py-1.5 text-muted">Sâu hơn</span>
              </div>
            }
          >
            Cùng một tài liệu nhưng em chọn được nhịp học: lược bớt ý phụ khi mới bắt đầu, hoặc đào
            sâu thêm khi đã nắm chắc.
          </FeatureCard>

          <FeatureCard
            icon={MessageCircleQuestion}
            title="Hỏi thầy, bám sát tài liệu"
            className="md:col-span-2"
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
            Gõ bất kỳ thắc mắc nào trong lúc học. Thầy tìm câu trả lời ngay trong tài liệu của em và
            luôn trích số trang — không bịa ngoài tài liệu.
          </FeatureCard>

          <FeatureCard
            icon={Repeat}
            title="Ôn tập ngắt quãng 1 · 3 · 7 ngày"
            tone="cream"
            className="md:col-span-2"
            visual={
              <div className="flex items-center justify-between rounded-xl bg-surface/80 px-3 py-2.5 text-center dark:bg-surface-2/80">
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
            Câu sai được thầy lên lịch hỏi lại sau 1, 3 rồi 7 ngày. Đúng liên tiếp là câu đó được
            xếp vào “đã thuộc” và gỡ khỏi lịch ôn.
          </FeatureCard>

          <FeatureCard
            icon={FileText}
            title="Ghi chú dính liền câu giảng"
            className="md:col-span-3"
            visual={
              <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Ghi chú của em</p>
                <p className="mt-1.5 border-l-2 border-accent pl-2.5 text-sm font-medium leading-relaxed text-ink">
                  Nhớ ý: màng sinh chất có tính thấm chọn lọc.
                </p>
                <p className="mt-1.5 pl-2.5 text-[11px] text-muted">Gắn với câu giảng • Trang 5</p>
              </div>
            }
          >
            Nghe đến đâu ghi chú đến đó — mỗi ghi chú gắn với đúng câu thầy vừa nói, mở lại trong
            tab Ghi chú là thấy nguyên đoạn tương ứng.
          </FeatureCard>

          <FeatureCard
            icon={Sparkles}
            title="Tiến độ rõ ràng mỗi ngày"
            className="md:col-span-3"
            visual={
              <div className="flex items-end justify-between gap-2 rounded-xl border border-line bg-surface-2 px-4 pb-3 pt-4 h-[72px]">
                {[34, 58, 30, 72, 48, 88, 64].map((h, i) => (
                  <span
                    key={i}
                    className={`w-full rounded-t-md ${i === 5 ? "bg-accent" : i === 6 ? "bg-primary" : "bg-brand/35"}`}
                    style={{ height: `${h}%` }}
                    aria-hidden
                  />
                ))}
              </div>
            }
          >
            Chuỗi ngày học, thời gian học, độ chính xác khi kiểm tra và lộ trình từng tài liệu — tất
            cả gọn trong một trang để em thấy mình đang tiến bộ mỗi ngày.
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}
