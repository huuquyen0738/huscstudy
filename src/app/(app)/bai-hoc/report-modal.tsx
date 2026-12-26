"use client";

import { useCallback, useRef, useState } from "react";
import { Check, Flag, Loader2, Quote, Send } from "lucide-react";
import { Modal } from "@/components/modal";
import { useToast } from "@/components/toast";
import { teacherRole, type TeacherVariant } from "@/components/teacher";
import { apiSend, errorMessage } from "@/lib/client";
import type { Sentence } from "@/lib/types";
import { cn } from "@/lib/utils";

export const REPORT_REASONS = [
  "Nội dung chưa đúng với tài liệu",
  "Câu giảng khó hiểu",
  "Giọng đọc hoặc âm thanh có vấn đề",
  "Lỗi hiển thị",
  "Góp ý khác",
] as const;

/** Hộp thoại góp ý cho câu giảng đang học. Chỉ gắn biểu mẫu khi mở để luôn bắt đầu sạch. */
export function ReportModal({
  open,
  onClose,
  lessonId,
  sentence,
  teacherVariant = "thay",
}: {
  open: boolean;
  onClose: () => void;
  lessonId: string;
  sentence: Sentence | null;
  teacherVariant?: TeacherVariant;
}) {
  if (!open) return null;
  return (
    <ReportForm
      onClose={onClose}
      lessonId={lessonId}
      sentence={sentence}
      teacherVariant={teacherVariant}
    />
  );
}

function ReportForm({
  onClose,
  lessonId,
  sentence,
  teacherVariant,
}: {
  onClose: () => void;
  lessonId: string;
  sentence: Sentence | null;
  teacherVariant: TeacherVariant;
}) {
  const { toast } = useToast();
  const teacher = teacherRole(teacherVariant);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [detail, setDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const handleClose = useCallback(() => {
    if (!submittingRef.current) onClose();
  }, [onClose]);

  async function handleSubmit() {
    if (!sentence || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await apiSend("/api/reports", "POST", {
        lessonId,
        sentenceId: sentence.id,
        reason,
        detail: detail.replace(/\s+/g, " ").trim().slice(0, 700),
      });
      toast(`${teacher.role} đã nhận được góp ý của em. Cảm ơn em rất nhiều!`, "success");
      submittingRef.current = false;
      onClose();
    } catch (err) {
      submittingRef.current = false;
      setSubmitting(false);
      toast(errorMessage(err), "error");
    }
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title="Báo lỗi câu giảng này"
      description={`${teacher.role} sẽ đọc lại và chỉnh sửa câu giảng này. Em mô tả càng rõ, ${teacher.roleLower} sửa càng nhanh nhé.`}
      className="max-w-lg"
    >
      {sentence ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2 px-3.5 py-3">
          <Quote className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
          <div className="min-w-0">
            <p className="line-clamp-3 font-serif text-[13px] italic leading-relaxed text-ink-2">
              {sentence.text}
            </p>
            <p className="mt-1 text-[11px] font-medium text-muted">Trang {sentence.page}</p>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <p className="text-sm font-semibold text-ink">Vấn đề em gặp phải</p>
        <div className="mt-2 space-y-1.5" role="radiogroup" aria-label="Lý do báo lỗi">
          {REPORT_REASONS.map((r) => {
            const active = reason === r;
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setReason(r)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[13px] font-medium transition",
                  active
                    ? "border-brand/45 bg-brand-soft text-ink"
                    : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 transition",
                    active ? "border-brand bg-brand text-white" : "border-line-strong bg-surface",
                  )}
                  aria-hidden
                >
                  {active ? <Check className="size-3" strokeWidth={3.5} /> : null}
                </span>
                {r}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="report-detail" className="text-sm font-semibold text-ink">
          Em muốn nói thêm điều gì?{" "}
          <span className="font-normal text-muted">(không bắt buộc)</span>
        </label>
        <textarea
          id="report-detail"
          value={detail}
          onChange={(e) => setDetail(e.target.value.slice(0, 700))}
          rows={3}
          placeholder="Ví dụ: Ý này trong tài liệu ghi khác ở trang 12…"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] leading-relaxed outline-none transition placeholder:text-muted focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/10"
        />
      </div>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleClose}
          disabled={submitting}
          className="h-10 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
        >
          Để sau
        </button>
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={submitting || !sentence}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Send className="size-4" aria-hidden />
          )}
          Gửi góp ý
        </button>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
        <Flag className="size-3.5 shrink-0 text-muted" aria-hidden />
        Góp ý chỉ gửi về cho đội ngũ EduFlow để cải thiện bài giảng, không hiện công khai.
      </p>
    </Modal>
  );
}
