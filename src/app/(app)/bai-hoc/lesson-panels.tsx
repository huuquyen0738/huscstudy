"use client";

import { memo, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
  ListVideo,
  Loader2,
  MessageCircleQuestion,
  Pencil,
  Play,
  Quote,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useToast } from "@/components/toast";
import { teacherRole, type TeacherVariant } from "@/components/teacher";
import { apiSend, errorMessage } from "@/lib/client";
import { PHASE_LABELS } from "@/lib/speech";
import { adaptTeacherText } from "@/lib/teacher-address";
import type { AskResponse, NoteDTO, Sentence } from "@/lib/types";
import { cn, formatRelativeDate } from "@/lib/utils";

export type PanelTab = "content" | "ask" | "notes";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  pages?: number[];
  grounded?: boolean;
  source?: "local" | "ai";
  refused?: boolean;
}

const PHASE_TONE: Record<Sentence["phase"], string> = {
  hook: "bg-accent-soft text-accent-ink",
  intro: "bg-brand-soft text-brand",
  explain: "bg-brand-soft text-brand",
  example: "bg-accent-soft text-accent-ink",
  question: "bg-terra-soft text-terra",
  summary: "bg-success-soft text-success",
  bridge: "bg-surface-3 text-ink-2",
};

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

export const LessonPanels = memo(function LessonPanels({
  lessonId,
  lessonTitle,
  keyPoints,
  sentences,
  currentIndex,
  currentSentence,
  initialNotes,
  tab,
  onTabChange,
  noteSignal,
  onJump,
  teacherVariant,
}: {
  lessonId: string;
  lessonTitle: string;
  keyPoints: string[];
  sentences: Sentence[];
  currentIndex: number;
  currentSentence: Sentence | null;
  initialNotes: NoteDTO[];
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  noteSignal: number;
  onJump: (index: number) => void;
  teacherVariant: TeacherVariant;
}) {
  const [notes, setNotes] = useState<NoteDTO[]>(initialNotes);
  const teacher = teacherRole(teacherVariant);

  // Khi máy chủ gửi danh sách ghi chú mới (đổi bài, tải lại), đồng bộ lại ngay khi render.
  const [prevInitialNotes, setPrevInitialNotes] = useState(initialNotes);
  if (prevInitialNotes !== initialNotes) {
    setPrevInitialNotes(initialNotes);
    setNotes(initialNotes);
  }

  const tabs: { key: PanelTab; label: string; icon: typeof ListVideo; badge?: number }[] = [
    { key: "content", label: "Nội dung", icon: ListVideo },
    { key: "ask", label: `Hỏi ${teacher.roleLower}`, icon: MessageCircleQuestion },
    { key: "notes", label: "Ghi chú", icon: StickyNote, badge: notes.length },
  ];

  return (
    <section
      id="lesson-panels"
      className="glass-card overflow-hidden rounded-[26px]"
    >
      {/* Thanh tab */}
      <div className="flex items-center gap-1 border-b border-line bg-surface-2/60 px-2 pt-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(t.key)}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-1.5 rounded-t-xl px-2 pb-2.5 pt-2 text-[13px] font-semibold transition sm:px-3",
                active
                  ? "bg-surface text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                  : "text-muted hover:bg-surface/50 hover:text-ink-2",
              )}
            >
              <t.icon className={cn("size-4", active ? "text-brand" : "")} aria-hidden />
              {t.label}
              {typeof t.badge === "number" && t.badge > 0 ? (
                <span
                  className={cn(
                    "inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                    active ? "bg-accent-soft text-accent-ink" : "bg-surface-3 text-ink-2",
                  )}
                >
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5">
        {tab === "content" ? (
          <TranscriptPanel
            sentences={sentences}
            currentIndex={currentIndex}
            onJump={onJump}
            teacherVariant={teacherVariant}
          />
        ) : tab === "ask" ? (
          <AskPanel
            lessonId={lessonId}
            lessonTitle={lessonTitle}
            keyPoints={keyPoints}
            onJump={onJump}
            sentences={sentences}
            teacherVariant={teacherVariant}
          />
        ) : (
          <NotesPanel
            lessonId={lessonId}
            sentences={sentences}
            currentSentence={currentSentence}
            notes={notes}
            setNotes={setNotes}
            noteSignal={noteSignal}
            onJump={onJump}
            teacherVariant={teacherVariant}
          />
        )}
      </div>
    </section>
  );
});

/* ─────────────────────────── Tab: Nội dung ─────────────────────────── */

function TranscriptPanel({
  sentences,
  currentIndex,
  onJump,
  teacherVariant,
}: {
  sentences: Sentence[];
  currentIndex: number;
  onJump: (index: number) => void;
  teacherVariant: TeacherVariant;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const teacher = teacherRole(teacherVariant);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) return;
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    const viewTop = container.scrollTop;
    const viewBottom = viewTop + container.clientHeight;
    if (top < viewTop + 8 || bottom > viewBottom - 8) {
      container.scrollTo({
        top: Math.max(0, top - container.clientHeight / 2 + active.offsetHeight / 2),
        behavior: "smooth",
      });
    }
  }, [currentIndex]);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 pb-3">
        <p className="text-[13px] text-muted">
          <span className="font-semibold text-ink-2">{sentences.length} câu giảng</span> • bấm vào
          câu để {teacher.roleLower} chuyển đến đó
        </p>
        <span className="hidden items-center gap-1 text-[11px] font-medium text-brand sm:inline-flex">
          <BookOpen className="size-3.5" aria-hidden />
          Kèm số trang nguồn
        </span>
      </div>

      <div
        ref={listRef}
        className="thin-scrollbar relative max-h-[520px] space-y-1.5 overflow-y-auto pr-1"
        role="list"
        aria-label="Lời giảng từng câu"
      >
        {sentences.map((s, i) => {
          const active = i === currentIndex;
          const passed = i < currentIndex;
          return (
            <button
              key={s.id}
              type="button"
              role="listitem"
              data-active={active ? "true" : undefined}
              onClick={() => onJump(i)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors",
                active
                  ? "border-brand/35 bg-brand-soft"
                  : "border-transparent hover:border-line hover:bg-surface-2",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition",
                  active
                    ? "bg-primary text-primary-ink"
                    : passed
                      ? "bg-success-soft text-success"
                      : "bg-surface-2 text-muted",
                )}
              >
                {active ? (
                  <Play className="ml-0.5 size-3" fill="currentColor" aria-hidden />
                ) : passed ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : (
                  i + 1
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold leading-none",
                      PHASE_TONE[s.phase] ?? "bg-surface-2 text-muted",
                    )}
                  >
                    {PHASE_LABELS[s.phase]}
                  </span>
                  <span className="text-[11px] font-medium text-muted">Trang {s.page}</span>
                </span>
                <span
                  className={cn(
                    "mt-1.5 block text-[13px] leading-relaxed",
                    active ? "font-medium text-ink" : "text-ink-2",
                  )}
                >
                  {s.text}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────── Tab: Hỏi thầy ─────────────────────────── */

function AskPanel({
  lessonId,
  lessonTitle,
  keyPoints,
  onJump,
  sentences,
  teacherVariant,
}: {
  lessonId: string;
  lessonTitle: string;
  keyPoints: string[];
  onJump: (index: number) => void;
  sentences: Sentence[];
  teacherVariant: TeacherVariant;
}) {
  const { toast } = useToast();
  const teacher = teacherRole(teacherVariant);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [asking, setAsking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgCounterRef = useRef(0);

  const nextMessageId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}_${msgCounterRef.current}`;
  };

  const suggestions = useMemo(() => {
    const out: string[] = [];
    const add = (s: string) => {
      const clean = s.replace(/\s+/g, " ").trim();
      if (clean.length >= 6 && !out.includes(clean)) out.push(clean);
    };
    if (lessonTitle) add(`${lessonTitle.replace(/[.?]+$/, "")} là gì?`);
    for (const kp of keyPoints) {
      if (out.length >= 3) break;
      add(truncate(kp, 120));
    }
    if (out.length === 0) {
      add("Nội dung chính của bài này là gì?");
      add("Giải thích giúp em phần quan trọng nhất");
    }
    return out.slice(0, 3);
  }, [lessonTitle, keyPoints]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, asking]);

  async function ask(question: string) {
    const q = question.replace(/\s+/g, " ").trim();
    if (q.length < 3 || asking) return;
    const userMsg: ChatMessage = { id: nextMessageId("u"), role: "user", text: q };
    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setAsking(true);
    try {
      const res = await apiSend<AskResponse>(`/api/lessons/${lessonId}/ask`, "POST", {
        question: q,
        history,
        teacher: teacherVariant,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("a"),
          role: "assistant",
          text: res.answer,
          pages: res.pages,
          grounded: res.grounded,
          source: res.source,
          refused: res.refused,
        },
      ]);
    } catch (err) {
      const msg = errorMessage(err);
      toast(msg, "error");
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("a"),
          role: "assistant",
          text: `${teacher.role} chưa trả lời được câu này: ${msg} Em thử gửi lại giúp ${teacher.roleLower} nhé.`,
          grounded: false,
          pages: [],
          source: "local",
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(input);
  }

  function jumpToPage(page: number) {
    const idx = sentences.findIndex((s) => s.page === page);
    if (idx >= 0) onJump(idx);
  }

  return (
    <div className="flex flex-col">
      <div
        ref={scrollRef}
        className="thin-scrollbar min-h-[280px] max-h-[440px] space-y-3.5 overflow-y-auto pr-1"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center px-2 py-5 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <MessageCircleQuestion className="size-5.5" aria-hidden />
            </span>
            <h3 className="mt-3 font-serif text-lg font-semibold text-ink">
              Có chỗ nào chưa rõ, em hỏi {teacher.roleLower} nhé
            </h3>
            <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-muted">
              {teacher.role} tra ngay trong tài liệu của em và luôn nói rõ thông tin nằm ở trang
              nào. {teacher.role} không bịa nội dung ngoài tài liệu.
            </p>
            <div className="mt-4 w-full space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Em có thể hỏi
              </p>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void ask(s)}
                  className="flex w-full items-start gap-2 rounded-xl border border-line bg-surface-2/70 px-3 py-2.5 text-left text-[13px] font-medium leading-snug text-ink-2 transition hover:border-brand/35 hover:bg-brand-soft hover:text-ink"
                >
                  <CircleHelp className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                  <span className="line-clamp-2">{s}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[88%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-primary-ink shadow-sm">
                  {m.text}
                </p>
              </div>
            ) : (
              <div key={m.id} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Sparkles className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 max-w-[90%]">
                  <div
                    className={cn(
                      "rounded-2xl rounded-tl-md border px-3.5 py-2.5",
                      m.grounded === false
                        ? "border-accent/35 bg-accent-soft/70"
                        : "border-line bg-surface-2",
                    )}
                  >
                    {m.source === "ai" || m.grounded === false ? (
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        {m.source === "ai" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand">
                            <Sparkles className="size-3" aria-hidden />
                            AI trả lời
                          </span>
                        ) : null}
                        {m.grounded === false ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide",
                              m.refused ? "text-muted" : "text-accent-ink dark:text-accent-hover",
                            )}
                          >
                            <TriangleAlert className="size-3.5" aria-hidden />
                            {m.refused ? "Không có trong tài liệu" : "Chưa chắc bám sát tài liệu"}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-2">
                      {m.text}
                    </p>
                    {m.pages && m.pages.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-muted">Trích từ</span>
                        {m.pages.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => jumpToPage(p)}
                            className="inline-flex items-center gap-1 rounded-full border border-brand/25 bg-surface px-2.5 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand-soft"
                            title="Chuyển đến câu giảng ở trang này"
                          >
                            Trang {p}
                            <ArrowUpRight className="size-3" aria-hidden />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ),
          )
        )}
        {asking ? (
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] text-muted">
              <Loader2 className="size-3.5 animate-spin text-brand" aria-hidden />
              {teacher.role} đang tra trong tài liệu…
            </div>
          </div>
        ) : null}
      </div>

      {messages.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {suggestions.slice(0, 2).map((s) => (
            <button
              key={s}
              type="button"
              disabled={asking}
              onClick={() => void ask(s)}
              className="max-w-full truncate rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2 transition hover:border-brand/35 hover:text-brand disabled:opacity-50"
            >
              {truncate(s, 42)}
            </button>
          ))}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-3.5">
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface-2 p-1.5 pl-3.5 transition focus-within:border-brand focus-within:bg-surface focus-within:ring-4 focus-within:ring-brand/10">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={400}
            disabled={asking}
            placeholder={`Hỏi ${teacher.roleLower} về nội dung tài liệu…`}
            aria-label={`Câu hỏi cho ${teacher.roleLower}`}
            className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={asking || input.trim().length < 3}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-ink transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Gửi câu hỏi"
          >
            {asking ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] leading-relaxed text-muted">
          Câu trả lời chỉ dựa trên nội dung tài liệu em đã tải lên, kèm số trang trích dẫn. Khi AI
          xử lý, chỉ đoạn trích liên quan được gửi tới nhà cung cấp AI.
        </p>
      </form>
    </div>
  );
}

/* ─────────────────────────── Tab: Ghi chú ─────────────────────────── */

function NotesPanel({
  lessonId,
  sentences,
  currentSentence,
  notes,
  setNotes,
  noteSignal,
  onJump,
  teacherVariant,
}: {
  lessonId: string;
  sentences: Sentence[];
  currentSentence: Sentence | null;
  notes: NoteDTO[];
  setNotes: React.Dispatch<React.SetStateAction<NoteDTO[]>>;
  noteSignal: number;
  onJump: (index: number) => void;
  teacherVariant: TeacherVariant;
}) {
  const { toast } = useToast();
  const teacher = teacherRole(teacherVariant);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (noteSignal <= 0) return;
    const t = setTimeout(() => {
      draftRef.current?.focus();
      draftRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 90);
    return () => clearTimeout(t);
  }, [noteSignal]);

  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    sentences.forEach((s, i) => map.set(s.id, i));
    return map;
  }, [sentences]);

  async function handleSaveDraft() {
    const text = draft.replace(/\s+/g, " ").trim();
    if (!currentSentence) return;
    if (!text) {
      toast("Em hãy nhập nội dung ghi chú trước nhé.", "info");
      draftRef.current?.focus();
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res = await apiSend<{ note: NoteDTO }>("/api/notes", "POST", {
        lessonId,
        sentenceId: currentSentence.id,
        text,
      });
      setNotes((prev) => [res.note, ...prev]);
      setDraft("");
      toast("Đã lưu ghi chú vào câu giảng này.", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(noteId: string) {
    const text = editText.replace(/\s+/g, " ").trim();
    if (!text) {
      toast("Nội dung ghi chú không được để trống.", "info");
      return;
    }
    if (busyId) return;
    setBusyId(noteId);
    try {
      const res = await apiSend<{ note: NoteDTO }>(`/api/notes/${noteId}`, "PATCH", { text });
      setNotes((prev) => prev.map((n) => (n.id === noteId ? res.note : n)));
      setEditingId(null);
      toast("Đã cập nhật ghi chú.", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(noteId: string) {
    if (busyId) return;
    setBusyId(noteId);
    try {
      await apiSend(`/api/notes/${noteId}`, "DELETE");
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setConfirmDeleteId(null);
      toast("Đã xoá ghi chú.", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {/* Soạn ghi chú cho câu hiện tại */}
      <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand">
            <StickyNote className="size-3.5" aria-hidden />
            Ghi chú cho câu đang học
          </p>
          {currentSentence ? (
            <span className="text-[11px] font-medium text-muted">
              Câu {Math.min(sentences.length, indexById.get(currentSentence.id) !== undefined ? (indexById.get(currentSentence.id) as number) + 1 : 1)} • Trang {currentSentence.page}
            </span>
          ) : null}
        </div>
        {currentSentence ? (
          <p className="mt-2 flex items-start gap-2 border-l-2 border-accent pl-2.5 font-serif text-[13px] italic leading-relaxed text-ink-2">
            <Quote className="mt-0.5 size-3.5 shrink-0 text-accent-hover" aria-hidden />
            <span className="line-clamp-2">{currentSentence.text}</span>
          </p>
        ) : null}
        <textarea
          ref={draftRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 600))}
          rows={3}
          placeholder={`Ghi lại điều em muốn nhớ từ câu ${teacher.roleLower} vừa giảng…`}
          aria-label="Nội dung ghi chú mới"
          className="mt-3 w-full resize-none rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] leading-relaxed outline-none transition placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] tabular-nums text-muted">{draft.length}/600</span>
          <button
            type="button"
            onClick={() => void handleSaveDraft()}
            disabled={saving || draft.trim().length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-ink transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Pencil className="size-3.5" aria-hidden />}
            Lưu ghi chú
          </button>
        </div>
      </div>

      {/* Danh sách ghi chú */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink-2">Ghi chú của em ({notes.length})</p>
        {notes.length > 0 ? (
          <span className="text-[11px] text-muted">Lưu kèm câu giảng & số trang</span>
        ) : null}
      </div>

      {notes.length === 0 ? (
        <div className="mt-2 flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-7 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-surface-2 text-muted">
            <StickyNote className="size-5" aria-hidden />
          </span>
          <p className="mt-2.5 text-sm font-semibold text-ink">Chưa có ghi chú nào</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Khi nghe đến ý quan trọng, em ghi lại một câu ngắn — {teacher.roleLower} sẽ đính ghi
            chú đó vào đúng câu giảng để lần sau mở ra là thấy ngay.
          </p>
        </div>
      ) : (
        <ul className="thin-scrollbar mt-2.5 max-h-[400px] space-y-2.5 overflow-y-auto pr-1">
          {notes.map((n) => {
            const sIdx = indexById.get(n.sentenceId);
            const editing = editingId === n.id;
            const busy = busyId === n.id;
            const quoteText = n.sentenceText
              ? sIdx !== undefined
                ? (sentences[sIdx]?.text ?? n.sentenceText)
                : adaptTeacherText(n.sentenceText, teacherVariant)
              : null;
            return (
              <li
                key={n.id}
                className="rounded-2xl border border-line bg-surface p-3.5 transition hover:border-line-strong"
              >
                {quoteText ? (
                  <button
                    type="button"
                    disabled={sIdx === undefined}
                    onClick={() => {
                      if (sIdx !== undefined) onJump(sIdx);
                    }}
                    className="flex w-full items-start gap-2 text-left font-serif text-[13px] italic leading-relaxed text-muted transition hover:text-brand disabled:cursor-default"
                    title={sIdx !== undefined ? "Chuyển đến câu giảng này" : undefined}
                  >
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-accent-hover" aria-hidden />
                    <span className="line-clamp-2">{quoteText}</span>
                  </button>
                ) : null}

                {editing ? (
                  <div className="mt-2.5">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value.slice(0, 600))}
                      rows={3}
                      autoFocus
                      className="w-full resize-none rounded-xl border border-brand/40 bg-surface-2 px-3 py-2 text-[13px] leading-relaxed outline-none focus:ring-4 focus:ring-brand/10"
                    />
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        disabled={busy}
                        className="h-8 rounded-lg border border-line px-3 text-xs font-semibold text-ink-2 transition hover:border-line-strong disabled:opacity-50"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(n.id)}
                        disabled={busy}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-ink transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
                        Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-2 whitespace-pre-wrap rounded-xl bg-accent-soft/55 px-3 py-2 text-[13px] font-medium leading-relaxed text-ink">
                      {n.text}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-muted">
                        {sIdx !== undefined ? `Câu ${sIdx + 1} • ` : ""}
                        {formatRelativeDate(n.updatedAt)}
                      </span>
                      <div className="flex items-center gap-1">
                        {sIdx !== undefined ? (
                          <button
                            type="button"
                            onClick={() => onJump(sIdx)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-brand transition hover:bg-brand-soft"
                          >
                            <Play className="size-3" fill="currentColor" aria-hidden />
                            Về câu này
                          </button>
                        ) : null}
                        {confirmDeleteId === n.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleDelete(n.id)}
                              disabled={busy}
                              className="inline-flex h-7 items-center gap-1 rounded-lg bg-danger px-2 text-[11px] font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
                            >
                              {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : null}
                              Xoá thật
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={busy}
                              className="h-7 rounded-lg px-2 text-[11px] font-semibold text-ink-2 transition hover:bg-surface-2"
                            >
                              Giữ
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(n.id);
                                setEditText(n.text);
                                setConfirmDeleteId(null);
                              }}
                              className="inline-flex size-7 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
                              aria-label="Sửa ghi chú"
                            >
                              <Pencil className="size-3.5" aria-hidden />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(n.id)}
                              className="inline-flex size-7 items-center justify-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
                              aria-label="Xoá ghi chú"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
