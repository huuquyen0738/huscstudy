"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { Blackboard } from "@/components/blackboard";
import { SubtitleText } from "@/components/subtitle-text";
import { Teacher, teacherRole, type TeacherGesture, type TeacherVariant } from "@/components/teacher";
import { estimateDuration } from "@/lib/speech";
import { adaptBoardNote, adaptTeacherText } from "@/lib/teacher-address";
import type { BoardNote } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DemoLine {
  text: string;
  phase: string;
  page: number;
  gesture: TeacherGesture;
  board: BoardNote;
}

const DEMO_LINES: DemoLine[] = [
  {
    text: "Em có bao giờ tự hỏi: vì sao cơ thể chúng ta lớn lên và lành lại sau mỗi vết thương?",
    phase: "Mở đầu",
    page: 1,
    gesture: "wave",
    board: {
      kind: "hook",
      title: "Vì sao cơ thể lớn lên?",
      subtitle: "Câu hỏi mở đầu",
      lines: ["Cùng thầy đi tìm câu trả lời ngay bên trong cơ thể em."],
    },
  },
  {
    text: "Câu trả lời nằm ở tế bào — đơn vị nhỏ nhất còn giữ được đầy đủ các đặc tính của sự sống.",
    phase: "Giải thích",
    page: 2,
    gesture: "point",
    board: {
      kind: "point",
      title: "Tế bào là gì?",
      subtitle: "Ý 1 / 3",
      badge: "Từ tài liệu",
      lines: ["Là đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật."],
      chips: ["tế bào", "sự sống"],
    },
  },
  {
    text: "Ví dụ nhé: cơ thể em giống như một tòa nhà, còn tế bào là những viên gạch được xếp nên tòa nhà ấy.",
    phase: "Ví dụ",
    page: 2,
    gesture: "open",
    board: {
      kind: "example",
      title: "Ví dụ minh hoạ",
      subtitle: "Thầy tự thêm để em dễ hình dung",
      badge: "Ví dụ minh hoạ",
      lines: ["Cơ thể = tòa nhà", "Tế bào = những viên gạch"],
      chips: ["ví dụ minh hoạ"],
    },
  },
  {
    text: "Vậy theo em, một sinh vật chỉ có một tế bào thì mọi hoạt động sống diễn ra ở đâu?",
    phase: "Dừng lại suy nghĩ",
    page: 2,
    gesture: "think",
    board: {
      kind: "question",
      title: "Một tế bào làm được tất cả?",
      badge: "Dừng lại suy nghĩ",
      question: "Sinh vật đơn bào sống và trao đổi chất ở đâu?",
      hint: "Nghĩ đến vi khuẩn — cơ thể chỉ gồm đúng một tế bào.",
      chips: ["đơn bào"],
    },
  },
];

/**
 * Lớp học thu nhỏ dùng cho trang giới thiệu: thầy đọc bằng giọng tiếng Việt có sẵn
 * của trình duyệt (nếu có), đồng thời miệng – cử chỉ – bảng phấn – phụ đề luôn
 * chạy theo cùng một tiến độ. Nếu trình duyệt không có giọng đọc, phụ đề và hoạt
 * ảnh vẫn tự chạy theo thời lượng ước lượng.
 */
export function TeacherDemo() {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [withVoice, setWithVoice] = useState(false);
  const [variant, setVariant] = useState<TeacherVariant>("thay");
  const variantRef = useRef<TeacherVariant>("thay");
  const teacher = teacherRole(variant);

  const idxRef = useRef(0);
  const playingRef = useRef(false);
  const progressRef = useRef(0);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const finishRef = useRef(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const supportsSpeech = useRef(false);

  const stopRaf = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
  }, []);

  const cancelSpeech = useCallback(() => {
    if (!supportsSpeech.current) return;
    utterRef.current = null;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* bỏ qua */
    }
  }, []);

  // Tìm giọng tiếng Việt có sẵn của trình duyệt.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    supportsSpeech.current = true;
    const pick = () => {
      try {
        const voices = window.speechSynthesis.getVoices();
        const vi = voices.find((v) => v.lang?.toLowerCase().startsWith("vi"));
        voiceRef.current = vi ?? null;
        setWithVoice(Boolean(vi));
      } catch {
        voiceRef.current = null;
      }
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
    };
  }, []);

  const startLineRef = useRef<(index: number) => void>(() => {});

  const finish = useCallback(
    (index: number) => {
      if (finishRef.current || idxRef.current !== index) return;
      finishRef.current = true;
      stopRaf();
      cancelSpeech();
      setSpeaking(false);
      if (index + 1 < DEMO_LINES.length) {
        const next = index + 1;
        idxRef.current = next;
        setIdx(next);
        progressRef.current = 0;
        setProgress(0);
        // phát tiếp câu sau nếu vẫn đang trong trạng thái play
        if (playingRef.current) {
          startLineRef.current(next);
        }
      } else {
        progressRef.current = 1;
        setProgress(1);
        playingRef.current = false;
        setPlaying(false);
      }
    },
    [cancelSpeech, stopRaf],
  );

  const startLine = useCallback(
    (index: number) => {
      const line = DEMO_LINES[index];
      const choice = variantRef.current;
      const text = adaptTeacherText(line.text, choice);
      finishRef.current = false;
      stopRaf();
      cancelSpeech();
      setSpeaking(true);

      const rate = 1;
      const totalMs = (estimateDuration(text) / rate) * 1000;

      if (supportsSpeech.current && voiceRef.current) {
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.voice = voiceRef.current;
          u.lang = "vi-VN";
          u.rate = rate;
          u.pitch = variantRef.current === "co" ? 1.08 : 0.82;
          u.onend = () => {
            if (utterRef.current === u) finish(index);
          };
          u.onerror = () => {
            /* để đồng hồ thời lượng tiếp tục chạy */
          };
          utterRef.current = u;
          window.speechSynthesis.speak(u);
        } catch {
          /* dùng đồng hồ thời lượng */
        }
      }

      lastTsRef.current = performance.now();
      const tick = (now: number) => {
        const dt = now - lastTsRef.current;
        lastTsRef.current = now;
        progressRef.current = Math.min(1, progressRef.current + dt / totalMs);
        setProgress(progressRef.current);
        if (progressRef.current >= 1) {
          finish(index);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelSpeech, finish, stopRaf],
  );

  const changeTeacher = useCallback((next: TeacherVariant) => {
    if (next === variantRef.current) return;
    variantRef.current = next;
    setVariant(next);
    // Đang phát dở thì đọc lại câu hiện tại bằng nhân vật / giọng mới.
    if (playingRef.current) startLineRef.current(idxRef.current);
  }, []);

  useEffect(() => {
    startLineRef.current = startLine;
  }, [startLine]);

  const goTo = useCallback(
    (index: number, keepPlaying: boolean) => {
      const safe = Math.max(0, Math.min(DEMO_LINES.length - 1, index));
      stopRaf();
      cancelSpeech();
      finishRef.current = false;
      idxRef.current = safe;
      setIdx(safe);
      progressRef.current = 0;
      setProgress(0);
      if (keepPlaying && playingRef.current) {
        startLine(safe);
      } else {
        setSpeaking(false);
      }
    },
    [cancelSpeech, startLine, stopRaf],
  );

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      playingRef.current = false;
      setPlaying(false);
      stopRaf();
      cancelSpeech();
      setSpeaking(false);
      return;
    }
    playingRef.current = true;
    setPlaying(true);
    // Nếu đang dừng giữa câu hoặc đã hết bài, phát lại câu hiện tại từ đầu.
    if (progressRef.current > 0) {
      progressRef.current = 0;
      setProgress(0);
    }
    startLineRef.current(idxRef.current);
  }, [cancelSpeech, stopRaf]);

  useEffect(() => {
    return () => {
      stopRaf();
      utterRef.current = null;
      if (supportsSpeech.current) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* bỏ qua */
        }
      }
    };
  }, [stopRaf]);

  const line = DEMO_LINES[idx];
  const displayText = adaptTeacherText(line.text, variant);
  const displayBoard = adaptBoardNote(line.board, variant);
  const ended = progress >= 0.999 && !playing;

  return (
    <div className="w-full">
      <div className="glass-panel rounded-[28px] p-3 text-ink sm:p-4">
        {/* Thanh tiêu đề nhỏ */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-terra/70" />
              <span className="size-2.5 rounded-full bg-accent/80" />
              <span className="size-2.5 rounded-full bg-brand/70" />
            </span>
            <span className="text-xs font-semibold text-ink-2">
              Lớp học của {teacher.title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-xl border border-line bg-surface-2 p-0.5"
              role="group"
              aria-label="Đổi giáo viên xem thử"
            >
              {(
                [
                  { id: "thay", label: "Thầy" },
                  { id: "co", label: "Cô" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => changeTeacher(v.id)}
                  aria-pressed={variant === v.id}
                  title={v.id === "co" ? "Xem cô My giảng thử" : "Xem thầy Minh giảng thử"}
                  className={cn(
                    "h-7 rounded-[9px] px-2.5 text-[11px] font-semibold transition",
                    variant === v.id
                      ? "bg-surface text-brand shadow-sm"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted">
              {speaking ? (
                <>
                  <span className="sound-bars text-brand" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  Đang giảng
                </>
              ) : ended ? (
                "Hết phần xem thử"
              ) : (
                "Sẵn sàng"
              )}
            </span>
          </div>
        </div>

        {/* Sân khấu lớp học */}
        <div className="wall-surface relative overflow-hidden rounded-[20px] border border-line/60 pb-0 pt-3 sm:pt-4">
          <div className="relative px-3 sm:px-4">
            <div className="relative z-10 mr-[19%] sm:mr-[21%]">
              <Blackboard note={displayBoard} noteKey={`${idx}-${line.phase}-${variant}`} page={line.page} compact />
            </div>
            <Teacher
              key={variant}
              decorative
              variant={variant}
              speaking={speaking}
              gesture={line.gesture}
              className="teacher-enter pointer-events-none absolute bottom-0 right-0 z-20 h-[78%] w-auto drop-shadow-[0_16px_18px_rgba(0,0,0,0.25)] sm:h-[84%]"
            />
            {/* Chân tường */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-transparent to-black/15" aria-hidden />
          </div>

          {/* Phụ đề chạy chữ */}
          <div className="relative z-30 mt-3 border-t border-white/10 bg-[#082a46]/92 px-4 py-3 backdrop-blur sm:px-5">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 rounded-md bg-chalk-accent/15 px-1.5 py-0.5 font-hand text-[15px] leading-none text-chalk-accent">
                {line.phase}
              </span>
              <p className="min-h-[3.25rem] text-[0.92rem] font-medium leading-relaxed text-chalk sm:min-h-[3rem] sm:text-[0.98rem]">
                <SubtitleText text={displayText} progress={progress} active={playing || speaking} />
              </p>
            </div>
          </div>
        </div>

        {/* Điều khiển */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1.5 pt-3.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goTo(idxRef.current - 1, playingRef.current)}
              disabled={idx === 0}
              className="inline-flex size-9 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-35"
              aria-label="Câu trước"
            >
              <SkipBack className="size-[18px]" aria-hidden />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex size-12 items-center justify-center rounded-full bg-primary text-primary-ink shadow-[0_12px_24px_-12px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-95"
              aria-label={playing ? "Tạm dừng" : progress > 0 && !ended ? "Phát lại câu này" : `Cho ${teacher.roleLower} giảng thử`}
            >
              {playing ? (
                <Pause className="size-5" fill="currentColor" aria-hidden />
              ) : progress > 0 && !ended ? (
                <RotateCcw className="size-[18px]" aria-hidden />
              ) : (
                <Play className="ml-0.5 size-5" fill="currentColor" aria-hidden />
              )}
            </button>
            <button
              type="button"
              onClick={() => goTo(idxRef.current + 1, playingRef.current)}
              disabled={idx === DEMO_LINES.length - 1}
              className="inline-flex size-9 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-35"
              aria-label="Câu sau"
            >
              <SkipForward className="size-[18px]" aria-hidden />
            </button>
          </div>

          <div className="flex flex-1 items-center justify-end gap-1.5 sm:flex-none sm:basis-44">
            {DEMO_LINES.map((item, i) => {
              const state = i < idx ? "done" : i === idx ? "current" : "todo";
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i, playingRef.current)}
                  className="group flex h-6 flex-1 items-center sm:max-w-14"
                  aria-label={`Đến câu ${i + 1}: ${item.phase}`}
                  aria-current={i === idx ? "true" : undefined}
                >
                  <span
                    className={cn(
                      "relative h-1.5 w-full overflow-hidden rounded-full transition-colors",
                      state === "done" && "bg-brand/60",
                      state === "current" && "bg-surface-3",
                      state === "todo" && "bg-surface-3 group-hover:bg-line-strong",
                    )}
                  >
                    {state === "current" ? (
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-100"
                        style={{ width: `${Math.round(progress * 100)}%` }}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="px-1.5 pb-1 pt-2.5 text-[11px] leading-relaxed text-muted">
          {withVoice
            ? `Bản xem thử đọc bằng giọng tiếng Việt có sẵn trên trình duyệt của em. Thử đổi giữa Thầy Minh và Cô My để xem cả nhân vật lẫn giọng đọc thay đổi. Trong lớp học thật, giáo viên đọc bằng giọng AI tự nhiên hơn.`
            : "Trình duyệt của em chưa có giọng tiếng Việt, nên bản xem thử minh hoạ bằng phụ đề và hoạt ảnh. Em vẫn đổi được giữa Thầy Minh và Cô My để xem hai nhân vật. Trong lớp học thật, giáo viên luôn có giọng đọc tiếng Việt."}
        </p>
      </div>
    </div>
  );
}
