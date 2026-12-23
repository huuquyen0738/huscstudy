"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  FolderOpen,
  GraduationCap,
  Library,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { Modal } from "@/components/modal";
import { useToast } from "@/components/toast";
import { apiGet, apiSend, errorMessage, openUploadDialog, requestDueRefresh } from "@/lib/client";
import type { DocumentSummaryDTO, Usage } from "@/lib/types";
import { cn, getGreeting, pct } from "@/lib/utils";
import { DocumentCard } from "./document-card";

type FilterKey = "all" | "ready" | "processing" | "error";

export function LibraryView({
  initialDocs,
  initialUsage,
  dailyLimit,
  userName,
  justOnboarded,
}: {
  initialDocs: DocumentSummaryDTO[];
  initialUsage: Usage;
  dailyLimit: number;
  userName: string;
  justOnboarded: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [docs, setDocs] = useState(initialDocs);
  const [usage, setUsage] = useState(initialUsage);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<DocumentSummaryDTO | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentSummaryDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [showWelcome, setShowWelcome] = useState(justOnboarded);

  const prevStatusRef = useRef<Map<string, DocumentSummaryDTO["status"]>>(
    new Map(initialDocs.map((d) => [d.id, d.status])),
  );
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Theo dõi khi prop server thay đổi (sau router.refresh) — điều chỉnh state ngay khi render.
  const [prevInitialDocs, setPrevInitialDocs] = useState(initialDocs);
  if (prevInitialDocs !== initialDocs) {
    setPrevInitialDocs(initialDocs);
    setDocs(initialDocs);
  }

  // Ghi nhận trạng thái mới nhất từ máy chủ để so sánh khi polling báo xong.
  useEffect(() => {
    for (const d of initialDocs) prevStatusRef.current.set(d.id, d.status);
  }, [initialDocs]);

  const [prevInitialUsage, setPrevInitialUsage] = useState(initialUsage);
  if (prevInitialUsage !== initialUsage) {
    setPrevInitialUsage(initialUsage);
    setUsage(initialUsage);
  }

  const hasProcessing = docs.some((d) => d.status === "processing");

  // Poll trạng thái xử lý khi còn tài liệu đang soạn.
  useEffect(() => {
    if (!hasProcessing) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const data = await apiGet<{
          documents: DocumentSummaryDTO[];
          usage: Usage;
          dailyLimit: number;
        }>("/api/documents");
        if (cancelled) return;
        setDocs(data.documents);
        setUsage(data.usage);
        for (const d of data.documents) {
          const before = prevStatusRef.current.get(d.id);
          if (before === "processing" && d.status === "ready") {
            toast(`Thầy đã soạn xong "${d.title}" — ${d.lessonCount} bài giảng sẵn sàng!`, "success");
            requestDueRefresh();
          } else if (before === "processing" && d.status === "error") {
            toast(d.errorMessage || "Có tài liệu chưa soạn được bài giảng.", "error");
          }
          prevStatusRef.current.set(d.id, d.status);
        }
        if (data.documents.some((d) => d.status === "processing")) {
          pollTimer.current = setTimeout(tick, 1500);
        }
      } catch {
        if (!cancelled) pollTimer.current = setTimeout(tick, 3000);
      }
    };

    pollTimer.current = setTimeout(tick, 900);
    return () => {
      cancelled = true;
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
  }, [hasProcessing, toast]);

  const counts = useMemo(
    () => ({
      all: docs.length,
      ready: docs.filter((d) => d.status === "ready").length,
      processing: docs.filter((d) => d.status === "processing").length,
      error: docs.filter((d) => d.status === "error").length,
    }),
    [docs],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      if (filter !== "all" && d.status !== filter) return false;
      if (!q) return true;
      return d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q);
    });
  }, [docs, filter, query]);

  const totals = useMemo(() => {
    let lessons = 0;
    let done = 0;
    for (const d of docs) {
      lessons += d.lessonCount;
      done += d.completedCount;
    }
    return { lessons, done };
  }, [docs]);

  const justOnboardedRef = useRef(justOnboarded);
  useEffect(() => {
    if (!justOnboarded) return;
    // Xoá ?chao=1 khỏi địa chỉ để tải lại trang không hiện lại lời chào.
    const t = setTimeout(() => {
      if (justOnboardedRef.current) {
        router.replace("/thu-vien", { scroll: false });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [justOnboarded, router]);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGet<{ documents: DocumentSummaryDTO[]; usage: Usage }>("/api/documents");
      setDocs(data.documents);
      setUsage(data.usage);
    } catch {
      /* giữ nguyên danh sách hiện tại */
    }
  }, []);

  async function handleRename() {
    if (!renameTarget) return;
    const title = renameValue.replace(/\s+/g, " ").trim();
    if (!title) {
      setRenameError("Em hãy nhập tên tài liệu trước nhé.");
      return;
    }
    if (title.length > 120) {
      setRenameError("Tên tài liệu tối đa 120 ký tự.");
      return;
    }
    setBusyId(renameTarget.id);
    try {
      await apiSend(`/api/documents/${renameTarget.id}`, "PATCH", { title });
      setDocs((prev) => prev.map((d) => (d.id === renameTarget.id ? { ...d, title } : d)));
      toast("Đã đổi tên tài liệu.", "success");
      setRenameTarget(null);
      router.refresh();
    } catch (err) {
      setRenameError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await apiSend(`/api/documents/${deleteTarget.id}`, "DELETE");
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast("Đã xoá tài liệu khỏi thư viện.", "success");
      requestDueRefresh();
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleRetry(doc: DocumentSummaryDTO) {
    if (busyId) return;
    setBusyId(doc.id);
    try {
      const data = await apiSend<{ document: DocumentSummaryDTO }>(
        `/api/documents/${doc.id}/reprocess`,
        "POST",
      );
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? data.document : d)));
      prevStatusRef.current.set(doc.id, "processing");
      toast("Thầy đang thử soạn lại tài liệu này.", "info");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  }

  const usedToday = usage.docsProcessed;
  const remainingToday = Math.max(0, dailyLimit - usedToday);

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: counts.all },
    { key: "ready", label: "Sẵn sàng", count: counts.ready },
    { key: "processing", label: "Đang soạn", count: counts.processing },
    ...(counts.error > 0 ? [{ key: "error" as FilterKey, label: "Cần thử lại", count: counts.error }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* Lời chào vừa hoàn tất khảo sát */}
      {showWelcome ? (
        <div className="anim-fade-up relative overflow-hidden rounded-[26px] border border-brand/25 bg-brand-soft px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-ink">
              <GraduationCap className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-lg font-semibold text-ink">
                Lớp học đã sẵn sàng, {userName.split(" ").slice(-1)[0]} ơi!
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                Thầy đã tặng em 2 tài liệu mẫu có bài giảng sẵn. Em có thể học thử ngay, hoặc tải
                tài liệu của riêng mình lên để thầy soạn bài mới.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openUploadDialog()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-ink transition hover:bg-primary-hover"
                >
                  <UploadCloud className="size-4" aria-hidden />
                  Tải tài liệu đầu tiên
                </button>
                <button
                  type="button"
                  onClick={() => setShowWelcome(false)}
                  className="inline-flex h-9 items-center rounded-full border border-brand/25 bg-surface/70 px-4 text-xs font-semibold text-ink-2 transition hover:bg-surface"
                >
                  Để sau
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowWelcome(false)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface/70"
              aria-label="Đóng lời chào"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}

      {/* Tiêu đề + tổng quan */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            {getGreeting()}, {userName}
          </p>
          <h1 className="mt-1.5 font-serif text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.25rem]">
            Thư viện của em
          </h1>
          <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-2">
            Mỗi tài liệu là một khóa học nhỏ: thầy soạn bài giảng 5 bước, câu hỏi kiểm tra và lịch
            ôn tập riêng cho từng phần.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openUploadDialog()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_14px_26px_-16px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99]"
          >
            <Plus className="size-[18px]" aria-hidden />
            Tải tài liệu lên
          </button>
          <span className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-muted">
            <Sparkles className="size-3.5 text-accent-hover" aria-hidden />
            Hôm nay còn {remainingToday}/{dailyLimit} lượt tải
          </span>
        </div>
      </div>

      {/* Thẻ số liệu nhanh */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            icon: Library,
            label: "Tài liệu",
            value: counts.all,
            hint: `${counts.ready} đã sẵn sàng`,
            tone: "bg-brand-soft text-brand",
          },
          {
            icon: BookOpen,
            label: "Bài giảng",
            value: totals.lessons,
            hint: "Thầy đã soạn",
            tone: "bg-accent-soft text-accent-hover",
          },
          {
            icon: CheckCircle2,
            label: "Đã hoàn thành",
            value: totals.done,
            hint: totals.lessons ? `${pct(totals.done, totals.lessons)}% lộ trình` : "Bắt đầu thôi",
            tone: "bg-success-soft text-success",
          },
          {
            icon: Loader2,
            label: "Đang soạn",
            value: counts.processing,
            hint: counts.processing ? "Thầy đang đọc tài liệu" : "Không có tài liệu chờ",
            tone: "bg-surface-3 text-ink-2",
            spin: counts.processing > 0,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5"
          >
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", stat.tone)}>
              <stat.icon className={cn("size-5", stat.spin && "animate-spin")} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-serif text-[1.55rem] font-semibold leading-none text-ink">
                {stat.value}
              </p>
              <p className="mt-1 truncate text-xs font-semibold text-ink-2">{stat.label}</p>
              <p className="truncate text-[11px] text-muted">{stat.hint}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Bộ lọc + tìm kiếm */}
      {docs.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Lọc tài liệu">
            {filters.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition",
                    active
                      ? "border-primary bg-primary text-primary-ink shadow-sm"
                      : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
                  )}
                >
                  {f.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
                      active ? "bg-white/18 text-primary-ink" : "bg-surface-2 text-muted",
                    )}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên tài liệu hoặc tệp…"
              aria-label="Tìm tài liệu"
              className="h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm outline-none transition placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </div>
        </div>
      ) : null}

      {/* Danh sách */}
      {docs.length === 0 ? (
        <EmptyLibrary />
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[26px] border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-muted">
            <Search className="size-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-xl font-semibold text-ink">
            Không tìm thấy tài liệu phù hợp
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            {query
              ? `Không có tài liệu nào khớp với “${query}”. Em thử từ khoá khác hoặc bỏ bộ lọc nhé.`
              : "Chưa có tài liệu nào ở mục này."}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
          >
            <RotateCcw className="size-4" aria-hidden />
            Xoá bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              menuOpen={menuId === doc.id}
              busy={busyId === doc.id}
              onMenuToggle={() => setMenuId((cur) => (cur === doc.id ? null : doc.id))}
              onRename={() => {
                setRenameTarget(doc);
                setRenameValue(doc.title);
                setRenameError(null);
              }}
              onDelete={() => setDeleteTarget(doc)}
              onRetry={() => void handleRetry(doc)}
            />
          ))}
        </div>
      )}

      {/* Gợi ý nhỏ cuối trang */}
      {docs.length > 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 leading-relaxed">
            <FileText className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            Em có thể tải lên PDF có chữ, DOCX, PPTX hoặc TXT — tối đa {dailyLimit} tài liệu mỗi
            ngày. Tài liệu đang soạn sẽ tự cập nhật, em không cần tải lại trang.
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand transition hover:gap-2"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Làm mới danh sách
          </button>
        </div>
      ) : null}

      {/* Hộp thoại đổi tên */}
      <Modal
        open={Boolean(renameTarget)}
        onClose={() => {
          if (!busyId) setRenameTarget(null);
        }}
        title="Đổi tên tài liệu"
        description="Tên mới sẽ hiện trong thư viện và trên đầu mỗi bài giảng."
        className="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRename();
          }}
        >
          <label htmlFor="rename-input" className="text-sm font-semibold text-ink">
            Tên tài liệu
          </label>
          <input
            id="rename-input"
            type="text"
            maxLength={120}
            value={renameValue}
            onChange={(e) => {
              setRenameValue(e.target.value);
              setRenameError(null);
            }}
            className={cn(
              "mt-2 h-11 w-full rounded-xl border bg-surface-2 px-3.5 text-sm font-medium outline-none transition focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/10",
              renameError ? "border-danger" : "border-line",
            )}
          />
          {renameError ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
              <AlertTriangle className="size-3.5" aria-hidden />
              {renameError}
            </p>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              disabled={Boolean(busyId)}
              className="h-10 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={Boolean(busyId)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover disabled:opacity-60"
            >
              {busyId ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Lưu tên mới
            </button>
          </div>
        </form>
      </Modal>

      {/* Hộp thoại xoá */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        title="Xoá tài liệu này?"
        description="Toàn bộ bài giảng, tiến độ, ghi chú và lịch ôn tập của tài liệu sẽ bị xoá theo. Thao tác này không thể hoàn tác."
        className="max-w-md"
      >
        {deleteTarget ? (
          <div className="rounded-2xl border border-line bg-surface-2 px-3.5 py-3">
            <p className="text-sm font-semibold text-ink">{deleteTarget.title}</p>
            <p className="mt-0.5 truncate text-xs text-muted">
              {deleteTarget.fileName} • {deleteTarget.lessonCount} bài giảng
            </p>
          </div>
        ) : null}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            disabled={deleteBusy}
            className="h-10 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            Giữ lại
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={deleteBusy}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
          >
            {deleteBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            Xoá vĩnh viễn
          </button>
        </div>
      </Modal>
    </div>
  );
}

function EmptyLibrary() {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-dashed border-line-strong bg-surface/70 px-6 py-14 text-center sm:py-16">
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/15 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-brand/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <FolderOpen className="size-7" aria-hidden />
        </span>
        <h2 className="mt-4 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
          Thư viện đang trống
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Tải lên tài liệu đầu tiên — một chương sách, đề cương ôn thi hay slide bài giảng — thầy
          sẽ đọc và soạn thành các bài học ngắn có bảng phấn, câu hỏi kiểm tra và lịch ôn tập.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => openUploadDialog()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_16px_30px_-18px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
          >
            <UploadCloud className="size-4.5" aria-hidden />
            Tải tài liệu lên
          </button>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="size-3.5" aria-hidden /> PDF · DOCX · PPTX · TXT
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5" aria-hidden /> Soạn bài trong 15–30 giây
          </span>
        </div>
      </div>
    </div>
  );
}
