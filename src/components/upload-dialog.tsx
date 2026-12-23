"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  AlertTriangle,
  FileText,
  Loader2,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { ACCEPT_ATTR, SUPPORTED_EXTENSIONS } from "@/lib/constants";
import type { DocumentSummaryDTO } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";

type UploadStage = "idle" | "uploading" | "processing";

const FILE_STYLES: Record<string, { label: string; className: string }> = {
  pdf: { label: "PDF", className: "bg-terra-soft text-terra" },
  docx: { label: "DOCX", className: "bg-[#dfeaf6] text-[#2a5e96] dark:bg-[#1b3048] dark:text-[#9bc4ee]" },
  pptx: { label: "PPTX", className: "bg-accent-soft text-[#a8641a] dark:text-accent" },
  txt: { label: "TXT", className: "bg-surface-3 text-ink-2" },
};

function extensionOf(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : "";
}

function validateFile(file: File, maxFileMb: number): string | null {
  const ext = extensionOf(file.name);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(`.${ext}`)) {
    return "Định dạng file chưa được hỗ trợ. HuscStudy nhận PDF, DOCX, PPTX và TXT — em hãy kiểm tra lại đuôi file nhé.";
  }
  if (file.size <= 0) return "Tệp này rỗng. Em hãy chọn tệp khác nhé.";
  if (file.size > maxFileMb * 1024 * 1024) {
    return `Tệp nặng ${(file.size / 1024 / 1024).toFixed(1)} MB, vượt quá giới hạn ${maxFileMb} MB. Em hãy nén hoặc tách nhỏ tài liệu nhé.`;
  }
  return null;
}

function uploadFile(
  file: File,
  title: string,
  onProgress: (percent: number) => void,
): Promise<DocumentSummaryDTO> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.withCredentials = true;
    xhr.responseType = "text";

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error("Không gửi được tệp lên máy chủ. Em kiểm tra mạng rồi thử lại nhé."));
    xhr.onabort = () => reject(new Error("Quá trình tải lên đã bị huỷ."));
    xhr.ontimeout = () => reject(new Error("Tải tệp lên quá lâu. Em thử lại với tệp nhỏ hơn nhé."));
    xhr.timeout = 120_000;
    xhr.onload = () => {
      let data: { message?: string; error?: string; document?: DocumentSummaryDTO } | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.document) {
        resolve(data.document);
      } else {
        reject(
          new Error(
            data?.message ||
              (xhr.status === 413
                ? "Tệp quá lớn so với giới hạn cho phép."
                : "Không tải được tài liệu lên. Em hãy thử lại nhé."),
          ),
        );
      }
    };

    const form = new FormData();
    form.append("file", file);
    if (title.trim()) form.append("title", title.trim());
    xhr.send(form);
  });
}

interface UploadDialogProps {
  open: boolean;
  onClose: () => void;
  onUploaded: (docId: string) => void;
  maxFileMb: number;
  dailyLimit: number;
  usedToday: number;
}

/** Hộp thoại tải tài liệu: chỉ gắn phần thân khi mở để mỗi lần mở đều bắt đầu sạch. */
export function UploadDialog(props: UploadDialogProps) {
  if (!props.open) return null;
  return <UploadDialogInner {...props} />;
}

function UploadDialogInner({
  onClose,
  onUploaded,
  maxFileMb,
  dailyLimit,
  usedToday,
}: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [percent, setPercent] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragDepth = useRef(0);

  const uploading = stage !== "idle";
  const limitReached = usedToday >= dailyLimit;

  useEffect(() => {
    const t = setTimeout(() => closeRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !uploading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [uploading, onClose]);

  const pickFile = useCallback(
    (next: File | null) => {
      if (!next) return;
      const problem = validateFile(next, maxFileMb);
      if (problem) {
        setError(problem);
        setFile(null);
        return;
      }
      setError(null);
      setFile(next);
      setStage("idle");
      setPercent(0);
    },
    [maxFileMb],
  );

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    if (uploading) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    if (dropped) pickFile(dropped);
  };

  async function handleSubmit() {
    if (!file || uploading || limitReached) return;
    setError(null);
    setStage("uploading");
    setPercent(0);
    try {
      const doc = await uploadFile(file, title, (p) => {
        setPercent(p);
        if (p >= 100) setStage("processing");
      });
      onUploaded(doc.id);
    } catch (err) {
      setStage("idle");
      setPercent(0);
      setError(err instanceof Error ? err.message : "Không tải được tài liệu lên. Em hãy thử lại nhé.");
    }
  }

  const ext = file ? extensionOf(file.name) : "";
  const style = FILE_STYLES[ext] ?? FILE_STYLES.txt;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
    >
      <button
        type="button"
        className="anim-fade-in fixed inset-0 bg-black/50 backdrop-blur-[3px]"
        onClick={() => {
          if (!uploading) onClose();
        }}
        aria-label="Đóng hộp thoại tải tài liệu"
        tabIndex={-1}
      />
      <div className="anim-pop-in relative z-10 w-full max-w-lg rounded-t-[28px] border border-line bg-surface shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)] sm:rounded-[28px]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <UploadCloud className="size-5" aria-hidden />
            </span>
            <div>
              <h2 id="upload-title" className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
                Tải tài liệu lên
              </h2>
              <p className="mt-0.5 text-[13px] text-muted">
                Thầy sẽ đọc và soạn bài giảng trong khoảng 15–30 giây.
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-40"
            aria-label="Đóng"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="space-y-4 px-5 pb-6 pt-3 sm:px-7">
          {limitReached ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-accent/40 bg-accent-soft px-3.5 py-3 text-sm leading-relaxed text-ink">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
              <span>
                Hôm nay em đã tải lên đủ <strong>{dailyLimit}</strong> tài liệu (giới hạn mỗi ngày). Em quay
                lại vào ngày mai hoặc xoá bớt tài liệu cũ trong thư viện nhé — thầy vẫn soạn bài cho
                tài liệu mới vào ngày tiếp theo.
              </span>
            </div>
          ) : null}

          {/* Vùng kéo thả */}
          {!file ? (
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                if (uploading) return;
                dragDepth.current += 1;
                setDragOver(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (dragDepth.current === 0) setDragOver(false);
              }}
              onDrop={onDrop}
              className={cn(
                "relative rounded-[22px] border-2 border-dashed px-4 py-7 text-center transition-all duration-200 sm:py-9",
                dragOver
                  ? "scale-[1.01] border-brand bg-brand-soft"
                  : "border-line-strong bg-surface-2 hover:border-brand/50 hover:bg-surface-2/60",
              )}
            >
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT_ATTR}
                className="sr-only"
                onChange={(e) => {
                  pickFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                disabled={uploading || limitReached}
                aria-label="Chọn tệp tài liệu"
              />
              <span
                className={cn(
                  "mx-auto flex size-14 items-center justify-center rounded-2xl transition",
                  dragOver ? "bg-primary text-primary-ink" : "bg-surface text-brand shadow-sm",
                )}
              >
                <UploadCloud className="size-6" aria-hidden />
              </span>
              <p className="mt-3.5 text-[0.98rem] font-semibold text-ink">
                {dragOver ? "Thả tệp vào đây nhé!" : "Kéo thả tài liệu vào đây"}
              </p>
              <p className="mt-1 text-sm text-muted">
                hoặc{" "}
                <button
                  type="button"
                  disabled={uploading || limitReached}
                  onClick={() => inputRef.current?.click()}
                  className="font-semibold text-brand underline decoration-brand/40 underline-offset-4 transition hover:decoration-brand disabled:opacity-50"
                >
                  bấm để chọn tệp
                </button>{" "}
                từ máy của em
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                {Object.entries(FILE_STYLES).map(([key, v]) => (
                  <span
                    key={key}
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide",
                      v.className,
                    )}
                  >
                    {v.label}
                  </span>
                ))}
                <span className="ml-1 text-xs text-muted">tối đa {maxFileMb} MB</span>
              </div>
            </div>
          ) : (
            <div className="rounded-[22px] border border-line bg-surface-2 p-3.5">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold tracking-wide",
                    style.className,
                  )}
                >
                  <FileText className="mb-0.5 size-4" aria-hidden />
                  {style.label}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatBytes(file.size)} • Sẵn sàng để thầy đọc
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
                >
                  Đổi tệp
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setFile(null);
                    setError(null);
                  }}
                  className="inline-flex size-8 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-ink disabled:opacity-50"
                  aria-label="Bỏ chọn tệp"
                >
                  <X className="size-4" aria-hidden />
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPT_ATTR}
                  className="sr-only"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                  disabled={uploading}
                  aria-label="Chọn tệp tài liệu khác"
                />
              </div>

              <div className="mt-3.5">
                <label htmlFor="upload-title-input" className="text-xs font-semibold text-ink-2">
                  Tên tài liệu <span className="font-normal text-muted">(tuỳ chọn)</span>
                </label>
                <input
                  id="upload-title-input"
                  type="text"
                  maxLength={120}
                  value={title}
                  disabled={uploading}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Để trống, thầy sẽ tự đặt tên theo tệp"
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:opacity-60"
                />
              </div>
            </div>
          )}

          {/* Tiến độ tải lên */}
          {uploading ? (
            <div className="anim-fade-in rounded-2xl border border-line bg-surface-2 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2 text-sm font-medium text-ink">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin text-brand" aria-hidden />
                  {stage === "uploading"
                    ? `Đang tải tệp lên máy chủ… ${percent}%`
                    : "Đã nhận tệp — thầy đang mở lớp cho em…"}
                </span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={cn(
                    "h-full rounded-full bg-primary transition-[width] duration-300",
                    stage === "processing" && "progress-stripes",
                  )}
                  style={{ width: stage === "processing" ? "100%" : `${Math.max(6, percent)}%` }}
                />
              </div>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="anim-fade-in flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm font-medium leading-relaxed text-danger"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
              Hôm nay: {Math.min(usedToday, dailyLimit)}/{dailyLimit} tài liệu
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={uploading}
                className="h-11 flex-1 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50 sm:flex-none"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!file || uploading || limitReached}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink shadow-[0_14px_26px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <UploadCloud className="size-4" aria-hidden />
                )}
                {stage === "processing" ? "Đang gửi…" : "Thầy soạn bài giảng"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
