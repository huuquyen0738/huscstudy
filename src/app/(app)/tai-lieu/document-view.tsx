"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  FileText,
  Info,
  Layers,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { DocCover } from "@/components/doc-cover";
import { Modal } from "@/components/modal";
import { teacherRole, useTeacherVariant } from "@/components/teacher";
import { useToast } from "@/components/toast";
import { emptyDocumentBrief } from "@/lib/brief";
import { apiGet, apiSend, errorMessage, requestDueRefresh } from "@/lib/client";
import { adaptTeacherText } from "@/lib/teacher-address";
import { lessonHref, quizHref } from "@/lib/paths";
import type {
  DocumentAnalysisDTO,
  DocumentBriefDTO,
  DocumentDetailDTO,
  LessonSummaryDTO,
} from "@/lib/types";
import { cn, formatDateVN, formatMinutes, pct } from "@/lib/utils";

const STEPS = [
  { step: 1, label: "Đọc tài liệu", hint: "Kiểm tra định dạng, dung lượng và nội dung tệp." },
  { step: 2, label: "Trích xuất theo trang", hint: "Lấy toàn bộ chữ trong tài liệu, ghi nhớ số trang." },
  { step: 3, label: "Phân tích & chia bài", hint: "Tách chương, mục thành từng bài học vừa sức." },
  { step: 4, label: "Soạn lời giảng & câu hỏi", hint: "Viết bài giảng 5 bước, bảng phấn và 3 câu kiểm tra." },
  { step: 5, label: "Kiểm tra & hoàn thiện", hint: "Rà soát trích dẫn trang và lưu vào thư viện." },
];

export function DocumentView({ initialDetail }: { initialDetail: DocumentDetailDTO }) {
  const router = useRouter();
  const { toast } = useToast();
  const teacher = teacherRole(useTeacherVariant());
  const [detail, setDetail] = useState(initialDetail);
  const [retrying, setRetrying] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [briefOpen, setBriefOpen] = useState(true);
  const doc = detail.document;
  const hasProcessing = doc.status === "processing";

  // Đồng bộ lại khi máy chủ gửi dữ liệu mới (sau router.refresh).
  const [prevInitial, setPrevInitial] = useState(initialDetail);
  if (prevInitial !== initialDetail) {
    setPrevInitial(initialDetail);
    setDetail(initialDetail);
  }

  // Khi tài liệu còn đang soạn: hỏi lại máy chủ cho tới khi xong.
  useEffect(() => {
    if (!hasProcessing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const docId = initialDetail.document.id;

    const tick = async () => {
      if (cancelled) return;
      try {
        const next = await apiGet<DocumentDetailDTO>(`/api/documents/${docId}`);
        if (cancelled) return;
        setDetail(next);
        if (next.document.status === "processing") {
          timer = setTimeout(() => void tick(), 1000);
        } else if (next.document.status === "ready") {
          toast(
            `${teacher.role} đã soạn xong ${next.lessons.length} bài giảng cho "${next.document.title}"!`,
            "success",
          );
          requestDueRefresh();
          router.refresh();
        } else {
          toast(next.document.errorMessage || "Tài liệu này chưa soạn được bài giảng.", "error");
          router.refresh();
        }
      } catch {
        if (!cancelled) timer = setTimeout(() => void tick(), 2500);
      }
    };

    timer = setTimeout(() => void tick(), 700);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [hasProcessing, initialDetail.document.id, router, toast]);

  async function handleRetry() {
    if (retrying) return;
    setRetrying(true);
    try {
      const data = await apiSend<{ document: DocumentDetailDTO["document"] }>(
        `/api/documents/${doc.id}/reprocess`,
        "POST",
      );
      setDetail((prev) => ({
        ...prev,
        document: data.document,
        lessons: [],
        stats: { ...prev.stats, lessonCount: 0, totalMinutes: 0, progressPercent: 0, chunkCount: 0 },
        brief: emptyDocumentBrief(),
        analysis: null,
      }));
      toast(`${teacher.role} đang thử soạn lại tài liệu này.`, "info");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setRetrying(false);
    }
  }

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await apiSend(`/api/documents/${doc.id}`, "DELETE");
      toast("Đã xoá tài liệu khỏi thư viện.", "success");
      requestDueRefresh();
      router.push("/thu-vien");
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
      setDeleting(false);
    }
  }

  const nextLesson = detail.lessons.find((l) => l.progress.status !== "completed") ?? null;
  const allDone = doc.status === "ready" && doc.lessonCount > 0 && doc.completedCount >= doc.lessonCount;

  return (
    <div className="space-y-6">
      {/* Đường dẫn quay lại */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/thu-vien"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-brand"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Thư viện
        </Link>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="size-3.5" aria-hidden />
          Xoá tài liệu
        </button>
      </div>

      {/* Thẻ đầu tài liệu */}
      <section className="glass-card overflow-hidden rounded-[28px]">
        <div className="grid md:grid-cols-[260px_1fr]">
          <DocCover
            coverIndex={doc.coverIndex}
            fileType={doc.fileType}
            className="min-h-[168px] w-full md:min-h-[230px]"
          />
          <div className="flex flex-col justify-between gap-5 p-5 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={doc.status} />
                {doc.isSample ? (
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink">
                    Tài liệu mẫu
                  </span>
                ) : null}
                <span className="text-xs text-muted">Cập nhật {formatDateVN(doc.updatedAt)}</span>
              </div>
              <h1 className="mt-3 font-serif text-[1.7rem] font-semibold leading-[1.16] tracking-[-0.02em] text-ink sm:text-[2.1rem]">
                {doc.title}
              </h1>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="size-3.5" aria-hidden />
                  {doc.fileName}
                </span>
                {doc.pageCount > 0 ? <span>{doc.pageCount} trang</span> : null}
                {doc.status === "ready" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5" aria-hidden />
                    {formatMinutes(detail.stats.totalMinutes)} học
                  </span>
                ) : null}
              </p>
            </div>

            {doc.status === "ready" ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {nextLesson ? (
                  <Link
                    href={lessonHref(nextLesson.id)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99]"
                  >
                    {doc.completedCount === 0 ? (
                      <>
                        <Play className="size-4" fill="currentColor" aria-hidden />
                        Bắt đầu học bài 1
                      </>
                    ) : (
                      <>
                        Học tiếp: Bài {nextLesson.order}
                        <ArrowRight className="size-4" aria-hidden />
                      </>
                    )}
                  </Link>
                ) : (
                  <Link
                    href={detail.lessons[0] ? lessonHref(detail.lessons[0].id) : "/thu-vien"}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    Học lại từ bài 1
                  </Link>
                )}
                {allDone ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                    <CheckCircle2 className="size-4.5" aria-hidden />
                    Em đã hoàn thành tài liệu này
                  </span>
                ) : (
                  <p className="text-[13px] leading-relaxed text-muted">
                    {doc.completedCount}/{doc.lessonCount} bài đã xong •{" "}
                    {pct(doc.completedCount, doc.lessonCount)}% lộ trình
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {doc.status === "ready" ? (
          <div className="h-1.5 w-full bg-surface-3">
            <div
              className={cn("h-full transition-[width] duration-700", allDone ? "bg-accent" : "bg-primary")}
              style={{ width: `${pct(doc.completedCount, doc.lessonCount)}%` }}
            />
          </div>
        ) : null}
      </section>

      {/* Ý chính nhanh — rút gọn tài liệu dài dòng thành các ý trọng tâm */}
      {doc.status === "ready" && detail.brief.points.length > 0 ? (
        <BriefCard
          brief={detail.brief}
          docTitle={doc.title}
          open={briefOpen}
          onToggle={() => setBriefOpen((v) => !v)}
        />
      ) : null}

      {/* AI phân tích nội dung — tổng quan, chủ đề, thuật ngữ và gợi ý học tập */}
      {doc.status === "ready" ? (
        <AnalysisCard
          key={doc.id}
          docId={doc.id}
          docTitle={doc.title}
          pageCount={doc.pageCount}
          initialAnalysis={detail.analysis}
        />
      ) : null}

      {/* Đang xử lý */}
      {doc.status === "processing" ? (
        <ProcessingPanel
          progress={doc.progress}
          currentStep={doc.processingStep}
          label={doc.processingLabel}
        />
      ) : null}

      {/* Lỗi xử lý */}
      {doc.status === "error" ? (
        <section className="rounded-[28px] border border-danger/30 bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {teacher.role} chưa soạn được bài giảng từ tệp này
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                {doc.errorMessage || "Đã có lỗi xảy ra khi đọc tài liệu."}
              </p>
              <div className="mt-4 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
                <p className="font-semibold text-ink">Em có thể thử:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>Kiểm tra tệp không đặt mật khẩu và không phải ảnh chụp/scan thuần hình.</li>
                  <li>Với PDF scan, em dùng tính năng nhận dạng chữ (OCR) rồi tải lại tệp mới.</li>
                  <li>Thử tải lại tệp nhỏ hơn, hoặc chuyển tài liệu sang DOCX/TXT nếu được.</li>
                </ul>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleRetry()}
                  disabled={retrying}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover disabled:opacity-60"
                >
                  {retrying ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <RefreshCw className="size-4" aria-hidden />
                  )}
                  Thử soạn lại
                </button>
                <Link
                  href="/thu-vien"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
                >
                  Về thư viện tải tệp khác
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Lộ trình bài học */}
      {doc.status === "ready" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <section>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                  Lộ trình học
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
                  {detail.lessons.length} bài giảng theo thứ tự
                </h2>
              </div>
              <span className="hidden items-center gap-1.5 text-xs text-muted sm:inline-flex">
                <Layers className="size-3.5" aria-hidden />
                {detail.stats.chunkCount} đoạn nội dung gốc
              </span>
            </div>

            {detail.lessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-10 text-center text-sm text-muted">
                Tài liệu này chưa có bài giảng nào.
              </div>
            ) : (
              <ol className="relative space-y-4">
                {detail.lessons.map((lesson, idx) => (
                  <LessonRow
                    key={lesson.id}
                    lesson={lesson}
                    isLast={idx === detail.lessons.length - 1}
                    nextLesson={detail.lessons[idx + 1] ?? null}
                  />
                ))}
              </ol>
            )}
          </section>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <div className="glass-card rounded-[24px] p-5">
              <h3 className="font-serif text-lg font-semibold text-ink">Tổng quan khóa học</h3>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  { icon: BookOpen, label: "Bài giảng", value: `${detail.stats.lessonCount} bài` },
                  { icon: Clock3, label: "Thời lượng", value: formatMinutes(detail.stats.totalMinutes) },
                  { icon: CheckCircle2, label: "Đã hoàn thành", value: `${detail.stats.completedCount}/${detail.stats.lessonCount} bài` },
                  { icon: FileText, label: "Số trang nguồn", value: doc.pageCount > 0 ? `${doc.pageCount} trang` : "—" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-ink-2">
                      <row.icon className="size-4 text-brand" aria-hidden />
                      {row.label}
                    </dt>
                    <dd className="font-semibold text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="glass-card rounded-[24px] p-5">
              <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
                <Sparkles className="size-4.5 text-accent-hover" aria-hidden />
                Cách {teacher.roleLower} soạn bài
              </h3>
              <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-ink-2">
                {[
                  "Mỗi bài đi đủ 5 bước: mở đầu, giảng giải, ví dụ, dừng suy nghĩ, tóm tắt.",
                  "Nội dung bám sát câu chữ trong tài liệu, luôn ghi số trang nguồn.",
                  `Ví dụ ${teacher.roleLower} tự thêm luôn được ghi rõ “Ví dụ minh hoạ”.`,
                  "Cuối bài có 3 câu kiểm tra, giải thích ngay khi em chọn.",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-brand" strokeWidth={3} aria-hidden />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[24px] border border-brand/20 bg-brand-soft p-5">
              <h3 className="flex items-center gap-2 font-serif text-[1.05rem] font-semibold text-ink">
                <ShieldCheck className="size-4.5 text-brand" aria-hidden />
                Học đúng cách
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
                Nghe hết bài giảng rồi làm 3 câu kiểm tra. Câu nào sai, {teacher.roleLower} tự nhắc
                em ôn lại sau 1, 3 rồi 7 ngày ở mục Ôn tập.
              </p>
              <Link
                href="/on-tap"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:gap-2"
              >
                Xem lịch ôn tập
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Hộp thoại xoá */}
      <Modal
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title="Xoá tài liệu này?"
        description="Toàn bộ bài giảng, tiến độ, ghi chú và lịch ôn tập của tài liệu sẽ bị xoá theo. Thao tác này không thể hoàn tác."
        className="max-w-md"
      >
        <div className="rounded-2xl border border-line bg-surface-2 px-3.5 py-3">
          <p className="text-sm font-semibold text-ink">{doc.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {doc.fileName} • {doc.lessonCount} bài giảng
          </p>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
            className="h-10 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            Giữ lại
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={deleting}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
            Xoá vĩnh viễn
          </button>
        </div>
      </Modal>
    </div>
  );
}

function formatCount(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.max(0, Math.round(n)));
}

/** Thẻ "Ý chính nhanh": bản rút gọn đúng trọng tâm của cả tài liệu, luôn kèm số trang nguồn. */
function BriefCard({
  brief,
  docTitle,
  open,
  onToggle,
}: {
  brief: DocumentBriefDTO;
  docTitle: string;
  open: boolean;
  onToggle: () => void;
}) {
  const { toast } = useToast();
  const teacher = teacherRole(useTeacherVariant());
  const [copied, setCopied] = useState(false);
  const { points, stats } = brief;

  async function handleCopy() {
    const text = points.map((p, i) => `${i + 1}. ${p.text} (tr. ${p.page})`).join("\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast(`Đã chép ${points.length} ý chính vào bộ nhớ tạm.`, "success");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast("Trình duyệt chưa cho phép chép tự động. Em có thể bôi đen từng ý để chép nhé.", "info");
    }
  }

  return (
    <section
      aria-label="Ý chính nhanh của tài liệu"
      className="glass-card anim-fade-up relative overflow-hidden rounded-[28px] p-5 sm:p-6"
    >
      {/* Đốm sáng trang trí */}
      <span className="orb orb-a pointer-events-none -right-10 -top-14 size-48" aria-hidden />
      <span className="orb orb-b pointer-events-none -bottom-16 left-1/3 size-40" aria-hidden />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-brand text-primary-ink shadow-[0_16px_28px_-16px_rgb(var(--shadow)/0.8)]">
            <Scissors className="size-5.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
              <Sparkles className="size-3.5" aria-hidden />
              Ý chính nhanh
            </p>
            <h2 className="mt-1 font-serif text-[1.35rem] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[1.55rem]">
              {docTitle}: gọn còn {points.length} ý trọng tâm
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-2">
              {teacher.role} đã đọc hết {formatCount(stats.sourceWords)} chữ trong tệp, lược bỏ
              đoạn dài dòng, câu dẫn nhập và ví dụ rườm rà — giữ lại những ý cốt lõi nhất, mỗi ý
              đều ghi rõ trang nguồn để em tra lại.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface/80 px-3.5 text-xs font-semibold text-ink-2 transition hover:border-brand/40 hover:text-brand active:scale-[0.98]"
            title="Sao chép toàn bộ ý chính"
          >
            {copied ? (
              <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            {copied ? "Đã chép" : "Sao chép"}
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls="brief-points"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-ink shadow-[0_12px_24px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.98]"
          >
            <ListChecks className="size-4" aria-hidden />
            {open ? "Thu gọn ý chính" : "Xem ý chính"}
            <ChevronDown
              className={cn("size-3.5 transition-transform duration-300", open && "rotate-180")}
              aria-hidden
            />
          </button>
        </div>
      </div>

      {/* Ba chỉ số rút gọn */}
      <div className="relative mt-4 grid gap-2 sm:grid-cols-3">
        {[
          {
            label: "Chữ đã lược bỏ",
            value: `${stats.reductionPercent}%`,
            hint: `Từ ${formatCount(stats.sourceWords)} chữ còn ${formatCount(stats.summaryWords)} chữ`,
          },
          {
            label: "Ý trọng tâm giữ lại",
            value: `${points.length} ý`,
            hint: `Chọn từ ${formatCount(stats.sourceSentences)} câu nội dung`,
          },
          {
            label: "Trích dẫn trang nguồn",
            value: `${new Set(points.map((p) => p.page)).size} trang`,
            hint: "Mỗi ý đều có số trang để đối chiếu",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="glass-chip rounded-2xl border border-line/70 bg-surface/70 px-3.5 py-2.5"
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
              {item.label}
            </p>
            <p className="mt-0.5 font-serif text-xl font-semibold leading-none text-brand">
              {item.value}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-muted">{item.hint}</p>
          </div>
        ))}
      </div>

      {open ? (
        <ol
          id="brief-points"
          className="relative mt-5 grid gap-2.5 lg:grid-cols-2"
          aria-label="Danh sách ý chính"
        >
          {points.map((p, i) => (
            <li
              key={`${p.page}-${i}`}
              className="anim-fade-up flex items-start gap-3 rounded-2xl border border-line/80 bg-surface/85 px-3.5 py-3 shadow-[0_10px_24px_-22px_rgb(var(--shadow)/0.7)] transition hover:border-brand/35 hover:bg-surface"
              style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-xs font-bold text-accent-ink">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-ink-2">{p.text}</span>
              <span
                className="shrink-0 rounded-full border border-brand/25 bg-brand-soft px-2 py-0.5 text-[10.5px] font-bold text-brand"
                title={`Trích từ trang ${p.page} của tài liệu`}
              >
                tr. {p.page}
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      <p className="relative mt-3.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Các ý chính được trích từ chính câu chữ trong tệp của em rồi nén gọn, không thêm nội dung
          ngoài tài liệu. Muốn hiểu sâu từng ý, em mở lộ trình bài giảng bên dưới nhé.
        </span>
      </p>
    </section>
  );
}

/** Thẻ "AI phân tích nội dung": tổng quan, ý trọng tâm, chủ đề, thuật ngữ và gợi ý học tập. */
function AnalysisCard({
  docId,
  docTitle,
  pageCount,
  initialAnalysis,
}: {
  docId: string;
  docTitle: string;
  pageCount: number;
  initialAnalysis: DocumentAnalysisDTO | null;
}) {
  const { toast } = useToast();
  const teacherVariant = useTeacherVariant();
  const teacher = teacherRole(teacherVariant);
  const [analysis, setAnalysis] = useState<DocumentAnalysisDTO | null>(initialAnalysis);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze(force: boolean) {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiSend<{ analysis: DocumentAnalysisDTO }>(
        `/api/documents/${docId}/analyze`,
        "POST",
        { force },
      );
      setAnalysis(data.analysis);
      if (data.analysis.generatedBy === "ai") {
        toast("AI đã phân tích xong nội dung tài liệu.", "success");
      } else {
        toast(
          `AI đang tạm bận nên ${teacher.roleLower} đã trích xuất phân tích từ nội dung tài liệu. Em có thể thử lại sau ít phút.`,
          "info",
        );
      }
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="AI phân tích nội dung tài liệu"
      className="glass-card anim-fade-up overflow-hidden rounded-[28px] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-brand text-primary-ink shadow-[0_16px_28px_-16px_rgb(var(--shadow)/0.8)]">
            <BrainCircuit className="size-5.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
              <Sparkles className="size-3.5" aria-hidden />
              AI phân tích nội dung
            </p>
            <h2 className="mt-1 font-serif text-[1.35rem] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[1.55rem]">
              Hiểu tài liệu trước khi bắt đầu học
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-2">
              AI đọc nội dung tài liệu “{docTitle}”, rút ra bức tranh tổng thể: ý trọng tâm, bố cục
              chủ đề, thuật ngữ cần nhớ và gợi ý cách học. Kết quả được lưu lại để em xem nhiều lần.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          {analysis ? (
            analysis.generatedBy === "ai" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand">
                <Sparkles className="size-3.5" aria-hidden />
                AI phân tích
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted">
                <BookOpenCheck className="size-3.5" aria-hidden />
                Trích xuất cục bộ
              </span>
            )
          ) : null}
          <button
            type="button"
            onClick={() => void analyze(Boolean(analysis))}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-ink shadow-[0_12px_24px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.98] disabled:cursor-wait disabled:opacity-65"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : analysis ? (
              <RefreshCw className="size-3.5" aria-hidden />
            ) : (
              <BrainCircuit className="size-4" aria-hidden />
            )}
            {loading
              ? "AI đang phân tích…"
              : analysis
                ? analysis.generatedBy === "ai"
                  ? "Phân tích lại"
                  : "Thử lại với AI"
                : "AI phân tích tài liệu"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="mt-5 rounded-2xl border border-line bg-surface-2/70 p-4" role="status" aria-live="polite">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
            <Loader2 className="size-4 animate-spin text-brand" aria-hidden />
            AI đang đọc và phân tích tài liệu…
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Thường mất 10–30 giây. Em cứ đợi {teacher.roleLower} một chút nhé.
          </p>
          <div className="mt-3 space-y-2 animate-pulse" aria-hidden>
            <div className="h-3 w-full rounded-full bg-surface-3" />
            <div className="h-3 w-11/12 rounded-full bg-surface-3" />
            <div className="h-3 w-2/3 rounded-full bg-surface-3" />
          </div>
        </div>
      ) : null}

      {error && !loading ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      ) : null}

      {!analysis && !loading ? (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-dashed border-line-strong bg-surface-2/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
            <span>
              {pageCount > 0 ? `Tài liệu có ${pageCount} trang. ` : ""}
              Bấm “AI phân tích tài liệu” để {teacher.roleLower} tóm tắt bố cục, chỉ ra ý trọng
              tâm và thuật ngữ cần nhớ. Khi AI tạm bận, {teacher.roleLower} sẽ dùng bản trích xuất
              cục bộ thay thế.
            </span>
          </p>
        </div>
      ) : null}

      {analysis && !loading ? (
        <div className="mt-5">
          {analysis.generatedBy === "local" ? (
            <p className="mb-4 flex items-start gap-2 rounded-2xl border border-accent/30 bg-accent-soft/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-2">
              <Info className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
              <span>
                AI đang tạm bận nên đây là bản trích xuất cục bộ từ nội dung tài liệu. Em có thể bấm
                “Thử lại với AI” sau ít phút để nhận phân tích đầy đủ hơn.
              </span>
            </p>
          ) : null}

          <p className="text-[14.5px] leading-relaxed text-ink-2">{analysis.overview}</p>

          {analysis.mainPoints.length > 0 ? (
            <div className="mt-5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                Ý trọng tâm
              </h3>
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {analysis.mainPoints.map((p, i) => (
                  <li
                    key={`${i}-${p.text.slice(0, 24)}`}
                    className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/55 px-3.5 py-2.5"
                  >
                    <span className="mt-0.5 flex size-5.5 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-[11px] font-bold text-accent-ink dark:text-accent-hover">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-[13px] leading-relaxed text-ink-2">
                      {p.text}
                    </span>
                    {p.page ? (
                      <span className="shrink-0 rounded-full border border-brand/25 bg-surface px-2 py-0.5 text-[10.5px] font-bold text-brand">
                        tr. {p.page}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {analysis.sections.length > 0 ? (
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                  Cấu trúc &amp; chủ đề chính
                </h3>
                <div className="mt-2.5 space-y-2">
                  {analysis.sections.map((s, i) => (
                    <div
                      key={`${i}-${s.title.slice(0, 24)}`}
                      className="rounded-2xl border border-line bg-surface px-3.5 py-3"
                    >
                      <p className="font-serif text-[15px] font-semibold leading-snug text-ink">
                        {s.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-5">
              {analysis.terms.length > 0 ? (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                    Thuật ngữ cần nhớ
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {analysis.terms.map((t, i) => (
                      <li
                        key={`${i}-${t.term.slice(0, 24)}`}
                        className="rounded-2xl border border-line bg-surface-2/55 px-3.5 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold leading-snug text-ink">{t.term}</p>
                          {t.page ? (
                            <span className="shrink-0 rounded-full border border-brand/25 bg-surface px-2 py-0.5 text-[10.5px] font-bold text-brand">
                              tr. {t.page}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{t.explanation}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {analysis.tips.length > 0 ? (
                <div className="rounded-2xl border border-brand/20 bg-brand-soft/70 px-4 py-3.5">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                    <Lightbulb className="size-3.5" aria-hidden />
                    Gợi ý cách học
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {analysis.tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-brand" strokeWidth={3} aria-hidden />
                        <span>{adaptTeacherText(tip, teacherVariant)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Khi dùng AI, chỉ bản tóm tắt chọn lọc theo trang được gửi tới nhà cung cấp AI đã cấu
          hình — không gửi tệp gốc. AI bận hoặc lỗi sẽ tự chuyển sang trích xuất cục bộ trên máy
          chủ.
        </span>
      </p>
    </section>
  );
}

function StatusPill({ status }: { status: DocumentDetailDTO["document"]["status"] }) {
  if (status === "ready") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-bold text-success">
        <CheckCircle2 className="size-3.5" aria-hidden />
        Sẵn sàng học
      </span>
    );
  }
  if (status === "processing") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        Đang soạn bài
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2.5 py-1 text-[11px] font-bold text-danger">
      <XCircle className="size-3.5" aria-hidden />
      Chưa soạn được
    </span>
  );
}

function ProcessingPanel({
  progress,
  currentStep,
  label,
}: {
  progress: number;
  currentStep: number;
  label: string;
}) {
  const teacher = teacherRole(useTeacherVariant());
  const [dots, setDots] = useState(".");
  useEffect(() => {
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 450);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="glass-card overflow-hidden rounded-[28px] p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Loader2 className="size-5.5 animate-spin" aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
              {teacher.role} đang soạn bài giảng{label ? ` — ${label.replace(/…$/, "")}` : ""}
              {dots}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Em cứ để trang này mở, tiến trình sẽ tự cập nhật. Thường chỉ mất 15–30 giây.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-baseline gap-1">
          <span className="font-serif text-4xl font-semibold tabular-nums leading-none text-ink">
            {progress}
          </span>
          <span className="text-sm font-semibold text-muted">%</span>
        </div>
      </div>

      <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-surface-3">
        <div
          className="progress-stripes h-full rounded-full bg-primary transition-[width] duration-700"
          style={{ width: `${Math.max(6, progress)}%` }}
        />
      </div>

      <ol className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((s) => {
          const done = progress >= 100 || currentStep > s.step;
          const active = !done && currentStep === s.step;
          return (
            <li
              key={s.step}
              className={cn(
                "rounded-2xl border px-3.5 py-3 transition-colors",
                done
                  ? "border-success/25 bg-success-soft/70"
                  : active
                    ? "border-brand/35 bg-brand-soft"
                    : "border-line bg-surface-2/60",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                    done
                      ? "bg-success text-white"
                      : active
                        ? "bg-primary text-primary-ink"
                        : "bg-surface-3 text-muted",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5" strokeWidth={3} aria-hidden />
                  ) : active ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    s.step
                  )}
                </span>
                <span
                  className={cn(
                    "text-[13px] font-semibold leading-snug",
                    done ? "text-success" : active ? "text-ink" : "text-muted",
                  )}
                >
                  {s.label}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{s.hint}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function LessonRow({
  lesson,
  isLast,
  nextLesson,
}: {
  lesson: LessonSummaryDTO;
  isLast: boolean;
  nextLesson: LessonSummaryDTO | null;
}) {
  const status = lesson.progress.status;
  const done = status === "completed";
  const started = status === "in_progress" || done;
  const best = lesson.progress.bestScore;
  const lectureDone = lesson.progress.lectureCompleted;

  return (
    <li className="relative flex gap-3.5 sm:gap-4">
      {/* Cột mốc */}
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-serif text-sm font-bold",
            done
              ? "border-success bg-success text-white"
              : status === "in_progress"
                ? "border-primary bg-primary text-primary-ink"
                : "border-line-strong bg-surface text-muted",
          )}
        >
          {done ? <Check className="size-4.5" strokeWidth={3} aria-hidden /> : lesson.order}
        </span>
        {!isLast ? <span className="mt-1 w-0.5 flex-1 rounded-full bg-line" aria-hidden /> : null}
      </div>

      {/* Thẻ bài học */}
      <article
        className={cn(
          "group mb-1 min-w-0 flex-1 rounded-[22px] border bg-surface p-4 transition-all duration-200 sm:p-5",
          done
            ? "border-success/25 hover:border-success/45"
            : status === "in_progress"
              ? "border-brand/35 shadow-[0_14px_30px_-26px_rgb(var(--shadow)/0.5)] hover:border-brand/55"
              : "border-line hover:border-brand/30 hover:shadow-[0_18px_36px_-30px_rgb(var(--shadow)/0.45)]",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  done
                    ? "bg-success-soft text-success"
                    : status === "in_progress"
                      ? "bg-brand-soft text-brand"
                      : "bg-surface-2 text-muted",
                )}
              >
                {done ? "Đã hoàn thành" : status === "in_progress" ? "Đang học" : "Chưa học"}
              </span>
              {lectureDone && !done ? (
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-ink">
                  Đã nghe xong bài giảng
                </span>
              ) : null}
              {lesson.verification ? (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-muted"
                  title="Tỉ lệ câu giảng đã được đối chiếu với nội dung gốc trong tài liệu"
                >
                  <ShieldCheck className="size-3.5 text-brand" aria-hidden />
                  Đối chiếu tài liệu {lesson.verification.score}%
                </span>
              ) : null}
            </div>
            <h3 className="mt-2 font-serif text-[1.22rem] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[1.32rem]">
              {lesson.title}
            </h3>
            {lesson.summary[0] ? (
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-2">
                {lesson.summary[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5" aria-hidden />
            {formatMinutes(lesson.estimatedMinutes)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5" aria-hidden />
            {lesson.sentenceCount} câu giảng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5" aria-hidden />
            {lesson.questionCount} câu kiểm tra
          </span>
          {lesson.pages.length > 0 ? (
            <span>
              Trang {lesson.pages[0]}
              {lesson.pages.length > 1 ? `–${lesson.pages[lesson.pages.length - 1]}` : ""}
            </span>
          ) : null}
        </div>

        {/* Ba ý chính rút gọn */}
        {lesson.keyPoints.length > 0 ? (
          <details className="group/details mt-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-ink-2 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5 text-brand" aria-hidden />
                Xem trước 3 ý chính của bài
              </span>
              <span className="text-muted transition group-open/details:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>
            <ul className="mt-2.5 space-y-1.5">
              {lesson.keyPoints.map((kp, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
                  <span className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold text-accent-ink">
                    {i + 1}
                  </span>
                  {kp}
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={lessonHref(lesson.id)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.99]",
              done
                ? "border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                : "bg-primary text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] hover:bg-primary-hover",
            )}
          >
            {done ? (
              <>
                <RotateCcw className="size-3.5" aria-hidden />
                Học lại
              </>
            ) : started ? (
              <>
                <Play className="size-3.5" fill="currentColor" aria-hidden />
                {lectureDone ? "Ôn lại bài giảng" : "Học tiếp bài giảng"}
              </>
            ) : (
              <>
                <Play className="size-3.5" fill="currentColor" aria-hidden />
                Vào học
              </>
            )}
          </Link>
          <Link
            href={quizHref(lesson.id)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition",
              done
                ? "border-accent/50 bg-accent-soft text-accent-ink hover:border-accent"
                : "border-line bg-surface text-ink-2 hover:border-brand/35 hover:text-brand",
            )}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            {best !== null ? `Làm kiểm tra • cao nhất ${best}/${lesson.progress.quizTotal}` : "Làm bài kiểm tra"}
          </Link>
          {!done && nextLesson && status === "in_progress" && lesson.progress.quizScore !== null ? (
            <span className="text-xs text-muted">Hoàn tất bài kiểm tra để đánh dấu xong bài.</span>
          ) : null}
        </div>
      </article>
    </li>
  );
}
