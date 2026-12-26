"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flag,
  Gauge,
  Info,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  StickyNote,
  TriangleAlert,
} from "lucide-react";
import { Blackboard } from "@/components/blackboard";
import { SubtitleText } from "@/components/subtitle-text";
import { Teacher, teacherRole, type TeacherGesture, type TeacherVariant } from "@/components/teacher";
import { useToast } from "@/components/toast";
import {
  apiGet,
  apiSend,
  errorMessage,
  getPreferredRate,
  getPreferredVoice,
  setPreferredRate,
  setPreferredVoice,
  subscribePrefs,
  type PreferredVoice,
} from "@/lib/client";
import { LEVEL_COOKIE } from "@/lib/constants";
import { docHref, lessonHref, quizHref } from "@/lib/paths";
import { LEVEL_LABELS, PHASE_LABELS, estimateDuration } from "@/lib/speech";
import { adaptSentence, adaptSentences, adaptTeacherText } from "@/lib/teacher-address";
import { resolveSpeech, speechUrls, type ResolvedSpeech } from "@/lib/tts-url";
import { isVoiceConfigActive, readVoiceConfig } from "@/lib/voice-client";
import type { BoardKind, LessonDetailDTO, Level, NoteDTO } from "@/lib/types";
import { cn, formatMinutes } from "@/lib/utils";
import { LessonPanels, type PanelTab } from "./lesson-panels";
import { ReportModal } from "./report-modal";

type EngineMode = "idle" | "loading" | "audio" | "speech" | "silent";

interface ProgressSaveResponse {
  progress: LessonDetailDTO["progress"] & { studySeconds?: number };
}

const LEVELS: Level[] = ["easy", "normal", "deep"];
const RATES = [0.8, 1, 1.15, 1.3];
const getServerVoice = (): PreferredVoice => "thay";
const getServerRate = (): number => 1;

const GESTURE_BY_KIND: Record<BoardKind, TeacherGesture> = {
  hook: "wave",
  agenda: "point",
  point: "point",
  example: "open",
  question: "think",
  summary: "point",
  bridge: "wave",
  formula: "point",
};

const MemoBlackboard = memo(Blackboard);
const MemoTeacher = memo(Teacher);

interface PrefetchEntry {
  index: number;
  text: string;
  voice: PreferredVoice;
  lang: string;
  promise: Promise<ResolvedSpeech>;
}

function rateLabel(r: number): string {
  return `${String(r).replace(".", ",")}×`;
}

function initialIndexFor(detail: LessonDetailDTO): number {
  const len = detail.sentences.length;
  if (len <= 1) return 0;
  if (detail.progress.lectureCompleted || detail.progress.status === "completed") return 0;
  return Math.max(0, Math.min(len - 1, detail.progress.lastSentenceIndex || 0));
}

function formatPages(pages: number[]): string {
  if (pages.length === 0) return "—";
  if (pages.length <= 2) return pages.map((p) => `tr. ${p}`).join(", ");
  return `tr. ${pages[0]}–${pages[pages.length - 1]} (${pages.length} trang)`;
}

/**
 * Lớp học tương tác: thầy Minh / cô My giảng từng câu, miệng – cử chỉ tay – bảng phấn – phụ đề
 * chạy theo cùng một tiến độ. Giọng đọc lấy từ /api/tts (có cache), tự chuyển sang
 * giọng tiếng Việt của trình duyệt rồi đến đồng hồ phụ đề nếu máy chủ không khả dụng.
 */
export function Classroom({
  initialLesson,
  initialNotes,
}: {
  initialLesson: LessonDetailDTO;
  initialNotes: NoteDTO[];
}) {
  const { toast } = useToast();

  const [lesson, setLesson] = useState(initialLesson);
  const [currentIndex, setCurrentIndex] = useState(() => initialIndexFor(initialLesson));
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [engineMode, setEngineModeState] = useState<EngineMode>("idle");
  const voice = useSyncExternalStore<PreferredVoice>(
    subscribePrefs,
    getPreferredVoice,
    getServerVoice,
  );
  const rate = useSyncExternalStore<number>(subscribePrefs, getPreferredRate, getServerRate);
  const [switchingLevel, setSwitchingLevel] = useState(false);
  const [tab, setTab] = useState<PanelTab>("content");
  const [noteSignal, setNoteSignal] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  // Đổi giữa thầy Minh và cô My: đổi cả nhân vật, lời xưng hô trên giao diện lẫn giọng đọc.
  const teacherVariant: TeacherVariant = voice === "co" ? "co" : "thay";
  const teacher = teacherRole(teacherVariant);
  const sentences = useMemo(
    () => adaptSentences(lesson.sentences, teacherVariant),
    [lesson.sentences, teacherVariant],
  );
  const currentSentence = sentences[currentIndex] ?? sentences[0] ?? null;
  const lectureDone = lesson.progress.lectureCompleted || finished;

  /* ─────────────────────────── Refs cho bộ phát ─────────────────────────── */

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const sentencesRef = useRef(initialLesson.sentences);
  const lessonIdRef = useRef(initialLesson.id);
  const langRef = useRef(initialLesson.language);
  const levelRef = useRef<Level>(initialLesson.level);
  const lectureCompletedRef = useRef(initialLesson.progress.lectureCompleted);
  const playingRef = useRef(false);
  const idxRef = useRef(currentIndex);
  const progressRef = useRef(0);
  const finishedRef = useRef(false);
  const tokenRef = useRef(0);
  const rafRef = useRef(0);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastUiTickRef = useRef(0);
  const engineModeRef = useRef<EngineMode>("idle");
  const voiceRef = useRef<PreferredVoice>("thay");
  const rateRef = useRef(1);
  const supportsSpeechRef = useRef(false);
  const browserVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const pendingSecondsRef = useRef(0);
  const lastAccrualRef = useRef(0);
  const lastSavedIndexRef = useRef(currentIndex);
  const pendingCompleteRef = useRef(false);
  const switchingLevelRef = useRef(false);
  const reportOpenRef = useRef(false);
  const startSentenceRef = useRef<(index: number) => void>(() => {});
  const finishRef = useRef<() => void>(() => {});
  // Danh sách đoạn audio của câu hiện tại (bản tĩnh chia câu dài thành nhiều đoạn ≤ 180 ký tự).
  const chunkUrlsRef = useRef<string[]>([]);
  const chunkIdxRef = useRef(0);
  // Hàm giải phóng blob URL khi dùng giọng AI nâng cao hoặc câu đã đổi.
  const chunkRevokeRef = useRef<() => void>(() => {});
  const prefetchRef = useRef<PrefetchEntry | null>(null);
  const lastFallbackNoticeRef = useRef<string | null>(null);

  /* ─────────────────────────── Đồng bộ ref ─────────────────────────── */

  useEffect(() => {
    sentencesRef.current = lesson.sentences;
    lessonIdRef.current = lesson.id;
    langRef.current = lesson.language;
    levelRef.current = lesson.level;
  }, [lesson.sentences, lesson.id, lesson.language, lesson.level]);

  useEffect(() => {
    lectureCompletedRef.current = lesson.progress.lectureCompleted;
  }, [lesson.progress.lectureCompleted]);

  useEffect(() => {
    reportOpenRef.current = reportOpen;
  }, [reportOpen]);

  /* ─────────────────────────── Tiện ích dừng phát ─────────────────────────── */

  const setEngineMode = useCallback((mode: EngineMode) => {
    engineModeRef.current = mode;
    setEngineModeState(mode);
  }, []);

  const clearRaf = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }, []);

  const clearWatchdog = useCallback(() => {
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  }, []);

  const clearEndTimer = useCallback(() => {
    if (endTimerRef.current) {
      clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  }, []);

  const cancelSpeech = useCallback(() => {
    utterRef.current = null;
    if (!supportsSpeechRef.current) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* bỏ qua */
    }
  }, []);

  const releaseChunks = useCallback(() => {
    const revoke = chunkRevokeRef.current;
    chunkRevokeRef.current = () => {};
    try {
      revoke();
    } catch {
      /* bỏ qua */
    }
    chunkUrlsRef.current = [];
  }, []);

  const discardPrefetch = useCallback(() => {
    const entry = prefetchRef.current;
    prefetchRef.current = null;
    if (entry) {
      void entry.promise
        .then((res) => {
          try {
            res.revoke();
          } catch {
            /* bỏ qua */
          }
        })
        .catch(() => {
          /* bỏ qua */
        });
    }
  }, []);

  const stopAllMedia = useCallback(() => {
    clearRaf();
    clearWatchdog();
    clearEndTimer();
    cancelSpeech();
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
      } catch {
        /* bỏ qua */
      }
    }
    releaseChunks();
    discardPrefetch();
  }, [cancelSpeech, clearEndTimer, clearRaf, clearWatchdog, discardPrefetch, releaseChunks]);

  /* ─────────────────────────── Lưu tiến độ ─────────────────────────── */

  const takeWholeSeconds = useCallback((): number => {
    const whole = Math.floor(pendingSecondsRef.current);
    if (whole > 0) pendingSecondsRef.current -= whole;
    return whole;
  }, []);

  const flushSeconds = useCallback((min = 1) => {
    const whole = Math.floor(pendingSecondsRef.current);
    if (whole < min) return;
    pendingSecondsRef.current -= whole;
    const id = lessonIdRef.current;
    void apiSend(`/api/lessons/${id}/progress`, "POST", { addSeconds: whole }).catch(() => {
      /* bỏ qua lỗi mạng khi tự lưu */
    });
  }, []);

  const persistIndex = useCallback((index: number) => {
    if (lastSavedIndexRef.current === index) return;
    lastSavedIndexRef.current = index;
    const id = lessonIdRef.current;
    void apiSend(`/api/lessons/${id}/progress`, "POST", { lastSentenceIndex: index }).catch(() => {
      /* bỏ qua lỗi mạng khi tự lưu */
    });
  }, []);

  const applyServerProgress = useCallback((p: ProgressSaveResponse["progress"]) => {
    lectureCompletedRef.current = p.lectureCompleted;
    setLesson((prev) =>
      prev
        ? {
            ...prev,
            progress: {
              status: p.status,
              lectureCompleted: p.lectureCompleted,
              lastSentenceIndex: p.lastSentenceIndex,
              quizScore: p.quizScore,
              bestScore: p.bestScore,
              quizTotal: p.quizTotal,
            },
          }
        : prev,
    );
  }, []);

  const finishLecture = useCallback(() => {
    const wasCompleted = lectureCompletedRef.current;
    lectureCompletedRef.current = true;
    pendingCompleteRef.current = true;
    setLesson((prev) =>
      prev
        ? {
            ...prev,
            progress: {
              ...prev.progress,
              lectureCompleted: true,
              status: prev.progress.status === "completed" ? "completed" : "in_progress",
            },
          }
        : prev,
    );
    if (!wasCompleted) {
      const role = teacherRole(voiceRef.current === "co" ? "co" : "thay").role;
      toast(`${role} đã giảng xong bài này! Em làm bài kiểm tra để nhớ lâu nhé.`, "success");
    }
    const payload = {
      lectureCompleted: true,
      lastSentenceIndex: Math.max(0, sentencesRef.current.length - 1),
      addSeconds: takeWholeSeconds(),
    };
    const id = lessonIdRef.current;
    void (async () => {
      try {
        const res = await apiSend<ProgressSaveResponse>(
          `/api/lessons/${id}/progress`,
          "POST",
          payload,
        );
        if (id === lessonIdRef.current) {
          pendingCompleteRef.current = false;
          applyServerProgress(res.progress);
        }
      } catch {
        /* sẽ thử lưu lại khi rời trang */
      }
    })();
  }, [applyServerProgress, takeWholeSeconds, toast]);

  /* ─────────────────────────── Bộ phát âm thanh ─────────────────────────── */

  const startFallback = useCallback(
    (index: number, token: number) => {
      if (token !== tokenRef.current || !playingRef.current || idxRef.current !== index) return;
      const mode = engineModeRef.current;
      if (mode === "speech" || mode === "silent") return;
      clearWatchdog();
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.pause();
        } catch {
          /* bỏ qua */
        }
      }
      const raw = sentencesRef.current[index];
      if (!raw) return;
      const s = adaptSentence(raw, voiceRef.current === "co" ? "co" : "thay");

      const currentRate = rateRef.current;
      const totalMs = Math.max(800, (estimateDuration(s.text) / currentRate) * 1000);
      let usedSpeech = false;
      if (supportsSpeechRef.current && browserVoiceRef.current) {
        try {
          const u = new SpeechSynthesisUtterance(s.text);
          u.voice = browserVoiceRef.current;
          u.lang = browserVoiceRef.current.lang || (langRef.current === "en" ? "en-US" : "vi-VN");
          u.rate = Math.min(2, Math.max(0.5, currentRate));
          u.pitch = langRef.current === "en" ? 1 : voiceRef.current === "thay" ? 0.82 : 1.04;
          u.onend = () => {
            if (token === tokenRef.current && playingRef.current) finishRef.current();
          };
          u.onerror = () => {
            /* để đồng hồ dự phòng chạy tiếp */
          };
          utterRef.current = u;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
          usedSpeech = true;
        } catch {
          usedSpeech = false;
        }
      }
      setEngineMode(usedSpeech ? "speech" : "silent");

      const startedAt = performance.now();
      const baseMs = progressRef.current * totalMs;
      lastUiTickRef.current = 0;
      const tick = (now: number) => {
        if (token !== tokenRef.current || !playingRef.current) return;
        const pr = Math.min(1, (baseMs + (now - startedAt)) / totalMs);
        if (now - lastUiTickRef.current >= 50 || pr >= 1) {
          lastUiTickRef.current = now;
          progressRef.current = pr;
          setProgress(pr);
        }
        if (pr < 1) rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      clearEndTimer();
      const safeMs = usedSpeech ? totalMs * 1.35 + 2500 : totalMs;
      endTimerRef.current = setTimeout(
        () => {
          if (token === tokenRef.current && playingRef.current) finishRef.current();
        },
        Math.max(300, safeMs - baseMs),
      );
    },
    [clearEndTimer, clearWatchdog, setEngineMode],
  );

  const startAudioLoop = useCallback((token: number) => {
    cancelAnimationFrame(rafRef.current);
    const tick = (now: number) => {
      if (token !== tokenRef.current || !playingRef.current) return;
      const audio = audioRef.current;
      if (audio && engineModeRef.current === "audio") {
        const d = audio.duration;
        if (Number.isFinite(d) && d > 0) {
          const chunks = Math.max(1, chunkUrlsRef.current.length);
          const chunk = Math.min(chunkIdxRef.current, chunks - 1);
          const pr = Math.max(0, Math.min(1, (chunk + audio.currentTime / d) / chunks));
          if (now - lastUiTickRef.current >= 50 || pr >= 1) {
            lastUiTickRef.current = now;
            progressRef.current = pr;
            setProgress(pr);
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const finishCurrent = useCallback(() => {
    const list = sentencesRef.current;
    const index = idxRef.current;
    if (index + 1 < list.length) {
      if (playingRef.current) startSentenceRef.current(index + 1);
      return;
    }
    // Hết câu cuối → kết thúc bài giảng
    clearRaf();
    clearWatchdog();
    clearEndTimer();
    cancelSpeech();
    playingRef.current = false;
    setPlaying(false);
    setSpeaking(false);
    setEngineMode("idle");
    lastAccrualRef.current = 0;
    progressRef.current = 1;
    setProgress(1);
    finishedRef.current = true;
    setFinished(true);
    finishLecture();
  }, [cancelSpeech, clearEndTimer, clearRaf, clearWatchdog, finishLecture, setEngineMode]);

  const prefetchNext = useCallback(
    (index: number, voiceChoice: PreferredVoice, lang: string) => {
      discardPrefetch();
      const nextRaw = sentencesRef.current[index + 1];
      if (!nextRaw) return;
      const next = adaptSentence(nextRaw, voiceChoice === "co" ? "co" : "thay");
      const customActive = typeof window !== "undefined" && isVoiceConfigActive(readVoiceConfig());
      if (customActive) {
        const promise = resolveSpeech(next.text, voiceChoice, lang);
        promise.catch(() => {});
        prefetchRef.current = {
          index: index + 1,
          text: next.text,
          voice: voiceChoice,
          lang,
          promise,
        };
        return;
      }
      try {
        const firstUrl = speechUrls(next.text, voiceChoice, lang)[0];
        if (!firstUrl) return;
        const pre = new Audio(firstUrl);
        pre.preload = "auto";
        preloadRef.current = pre;
      } catch {
        /* trình duyệt không cho tạo Audio */
      }
    },
    [discardPrefetch],
  );

  /** Phát đoạn audio hiện tại của câu (chunkIdxRef) và chuyển dự phòng nếu lỗi. */
  const playCurrentChunk = useCallback(
    (index: number, token: number) => {
      if (token !== tokenRef.current || !playingRef.current || idxRef.current !== index) return;
      const audio = audioRef.current;
      const chunkAt = chunkIdxRef.current;
      const url = chunkUrlsRef.current[chunkAt];
      if (!audio || !url) {
        startFallback(index, token);
        return;
      }
      try {
        audio.pause();
        audio.src = url;
        audio.defaultPlaybackRate = rateRef.current;
        audio.playbackRate = rateRef.current;
        try {
          audio.currentTime = 0;
        } catch {
          /* bỏ qua */
        }
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (
              token === tokenRef.current &&
              idxRef.current === index &&
              chunkIdxRef.current === chunkAt
            ) {
              startFallback(index, token);
            }
          });
        }
      } catch {
        startFallback(index, token);
      }
    },
    [startFallback],
  );

  const startSentence = useCallback(
    (index: number) => {
      const raw = sentencesRef.current[index];
      if (!raw) return;
      const token = ++tokenRef.current;
      clearRaf();
      clearWatchdog();
      clearEndTimer();
      cancelSpeech();
      releaseChunks();

      idxRef.current = index;
      setCurrentIndex(index);
      progressRef.current = 0;
      lastUiTickRef.current = 0;
      setProgress(0);
      finishedRef.current = false;
      setFinished(false);
      setSpeaking(true);
      setEngineMode("loading");
      persistIndex(index);

      const voiceChoice = voiceRef.current;
      const s = adaptSentence(raw, voiceChoice === "co" ? "co" : "thay");
      const lang = langRef.current;
      chunkIdxRef.current = 0;

      // Dùng lại kết quả đã tổng hợp sẵn cho câu kế tiếp nếu cùng giọng / ngôn ngữ.
      const cached = prefetchRef.current;
      let speechPromise: Promise<ResolvedSpeech>;
      if (
        cached &&
        cached.index === index &&
        cached.text === s.text &&
        cached.voice === voiceChoice &&
        cached.lang === lang
      ) {
        prefetchRef.current = null;
        speechPromise = cached.promise;
      } else {
        if (cached) {
          prefetchRef.current = null;
          void cached.promise
            .then((res) => {
              try {
                res.revoke();
              } catch {
                /* bỏ qua */
              }
            })
            .catch(() => {});
        }
        speechPromise = resolveSpeech(s.text, voiceChoice, lang);
      }

      const customActive = typeof window !== "undefined" && isVoiceConfigActive(readVoiceConfig());
      const watchdogMs = customActive ? 28_000 : 14_000;

      // Nếu giọng đọc treo quá lâu → chuyển sang giọng trình duyệt / phụ đề.
      watchdogRef.current = setTimeout(() => {
        if (
          token === tokenRef.current &&
          idxRef.current === index &&
          (engineModeRef.current === "loading" || engineModeRef.current === "audio")
        ) {
          startFallback(index, token);
        }
      }, watchdogMs);

      void speechPromise.then(
        (res) => {
          if (token !== tokenRef.current || idxRef.current !== index) {
            try {
              res.revoke();
            } catch {
              /* bỏ qua */
            }
            return;
          }
          if (engineModeRef.current === "speech" || engineModeRef.current === "silent") {
            try {
              res.revoke();
            } catch {
              /* bỏ qua */
            }
            return;
          }
          chunkUrlsRef.current = res.urls;
          chunkRevokeRef.current = res.revoke;
          chunkIdxRef.current = 0;

          if (res.fallbackReason) {
            if (lastFallbackNoticeRef.current !== res.fallbackReason) {
              lastFallbackNoticeRef.current = res.fallbackReason;
              toast(res.fallbackReason, "info");
            }
          } else {
            lastFallbackNoticeRef.current = null;
          }

          if (res.urls.length === 0) {
            startFallback(index, token);
            return;
          }
          playCurrentChunk(index, token);
          startAudioLoop(token);
        },
        () => {
          if (token === tokenRef.current && idxRef.current === index) {
            startFallback(index, token);
          }
        },
      );

      prefetchNext(index, voiceChoice, lang);
    },
    [
      cancelSpeech,
      clearEndTimer,
      clearRaf,
      clearWatchdog,
      persistIndex,
      playCurrentChunk,
      prefetchNext,
      releaseChunks,
      setEngineMode,
      startAudioLoop,
      startFallback,
      toast,
    ],
  );

  useEffect(() => {
    startSentenceRef.current = startSentence;
    finishRef.current = finishCurrent;
  }, [startSentence, finishCurrent]);

  /* ─────────────────────────── Sự kiện thẻ <audio> ─────────────────────────── */

  const handleAudioPlaying = useCallback(() => {
    if (!playingRef.current) return;
    const mode = engineModeRef.current;
    if (mode === "loading" || mode === "audio") {
      clearWatchdog();
      clearEndTimer();
      setEngineMode("audio");
    }
  }, [clearEndTimer, clearWatchdog, setEngineMode]);

  const handleAudioEnded = useCallback(() => {
    if (!playingRef.current) return;
    const mode = engineModeRef.current;
    if (mode !== "audio" && mode !== "loading") return;
    // Bản tĩnh chia câu dài thành nhiều đoạn → phát nối tiếp đoạn kế tiếp của cùng câu.
    if (chunkIdxRef.current + 1 < chunkUrlsRef.current.length) {
      chunkIdxRef.current += 1;
      const token = tokenRef.current;
      const index = idxRef.current;
      clearWatchdog();
      watchdogRef.current = setTimeout(() => {
        if (
          token === tokenRef.current &&
          idxRef.current === index &&
          (engineModeRef.current === "loading" || engineModeRef.current === "audio")
        ) {
          startFallback(index, token);
        }
      }, 14000);
      playCurrentChunk(index, token);
      return;
    }
    finishRef.current();
  }, [clearWatchdog, playCurrentChunk, startFallback]);

  const handleAudioError = useCallback(() => {
    if (!playingRef.current) return;
    const audio = audioRef.current;
    // Bỏ qua lỗi do chính mình đổi nguồn audio (abort) khi chuyển câu / chuyển đoạn.
    if (audio?.error?.code === 1) return;
    const mode = engineModeRef.current;
    if (mode === "loading" || mode === "audio") {
      startFallback(idxRef.current, tokenRef.current);
    }
  }, [startFallback]);

  /* ─────────────────────────── Điều khiển phát ─────────────────────────── */

  const goTo = useCallback(
    (index: number) => {
      const list = sentencesRef.current;
      if (list.length === 0) return;
      const safe = Math.max(0, Math.min(list.length - 1, index));
      if (playingRef.current) {
        startSentenceRef.current(safe);
        return;
      }
      tokenRef.current += 1;
      stopAllMedia();
      setEngineMode("idle");
      setSpeaking(false);
      finishedRef.current = false;
      setFinished(false);
      idxRef.current = safe;
      setCurrentIndex(safe);
      progressRef.current = 0;
      setProgress(0);
      persistIndex(safe);
    },
    [persistIndex, setEngineMode, stopAllMedia],
  );

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      playingRef.current = false;
      setPlaying(false);
      tokenRef.current += 1;
      stopAllMedia();
      setSpeaking(false);
      setEngineMode("idle");
      lastAccrualRef.current = 0;
      progressRef.current = 0;
      setProgress(0);
      flushSeconds(1);
      return;
    }
    let startIdx = idxRef.current;
    if (finishedRef.current || startIdx >= sentencesRef.current.length) startIdx = 0;
    playingRef.current = true;
    setPlaying(true);
    finishedRef.current = false;
    setFinished(false);
    startSentenceRef.current(startIdx);
  }, [flushSeconds, setEngineMode, stopAllMedia]);

  const replayCurrent = useCallback(() => {
    if (sentencesRef.current.length === 0) return;
    playingRef.current = true;
    setPlaying(true);
    finishedRef.current = false;
    setFinished(false);
    startSentenceRef.current(idxRef.current);
  }, []);

  const step = useCallback(
    (dir: number) => {
      const next = idxRef.current + dir;
      if (next < 0 || next >= sentencesRef.current.length) return;
      goTo(next);
    },
    [goTo],
  );

  const changeVoice = useCallback((next: PreferredVoice) => {
    if (next === voiceRef.current) return;
    voiceRef.current = next;
    setPreferredVoice(next);
    if (playingRef.current) startSentenceRef.current(idxRef.current);
  }, []);

  const changeRate = useCallback((nextRate: number) => {
    if (nextRate === rateRef.current) return;
    rateRef.current = nextRate;
    setPreferredRate(nextRate);
    const audio = audioRef.current;
    if (audio) {
      audio.defaultPlaybackRate = nextRate;
      audio.playbackRate = nextRate;
    }
    const mode = engineModeRef.current;
    if (playingRef.current && (mode === "speech" || mode === "silent")) {
      startSentenceRef.current(idxRef.current);
    }
  }, []);

  const handleLevel = useCallback(
    async (nextLevel: Level) => {
      if (nextLevel === levelRef.current || switchingLevelRef.current) return;
      switchingLevelRef.current = true;
      setSwitchingLevel(true);
      const id = lessonIdRef.current;
      try {
        document.cookie = `${LEVEL_COOKIE}=${nextLevel}; path=/; max-age=31536000; samesite=lax`;
        const data = await apiGet<LessonDetailDTO>(`/api/lessons/${id}?level=${nextLevel}`);
        if (id !== lessonIdRef.current) return;

        playingRef.current = false;
        tokenRef.current += 1;
        stopAllMedia();
        setPlaying(false);
        setSpeaking(false);
        setEngineMode("idle");
        setProgress(0);
        progressRef.current = 0;
        setFinished(false);
        finishedRef.current = false;

        const effectiveCompleted =
          data.progress.lectureCompleted ||
          data.progress.status === "completed" ||
          lectureCompletedRef.current;
        const startIdx = effectiveCompleted
          ? 0
          : Math.max(
              0,
              Math.min(data.sentences.length - 1, data.progress.lastSentenceIndex || 0),
            );

        idxRef.current = startIdx;
        setCurrentIndex(startIdx);
        sentencesRef.current = data.sentences;
        levelRef.current = data.level;
        langRef.current = data.language;
        lastSavedIndexRef.current = -1;
        setLesson((prev) => ({
          ...data,
          progress: {
            ...data.progress,
            lectureCompleted: data.progress.lectureCompleted || prev.progress.lectureCompleted,
            status:
              prev.progress.status === "completed" && data.progress.status !== "completed"
                ? "completed"
                : data.progress.status,
          },
        }));
        toast(
          `Đã chuyển sang mức độ “${LEVEL_LABELS[nextLevel].label.toLowerCase()}”. ${LEVEL_LABELS[nextLevel].hint}`,
          "info",
        );
      } catch (err) {
        toast(errorMessage(err), "error");
      } finally {
        switchingLevelRef.current = false;
        setSwitchingLevel(false);
      }
    },
    [setEngineMode, stopAllMedia, toast],
  );

  const closeReport = useCallback(() => setReportOpen(false), []);
  const handleTabChange = useCallback((next: PanelTab) => setTab(next), []);
  const handlePanelJump = useCallback(
    (index: number) => {
      goTo(index);
    },
    [goTo],
  );

  const openNotesForCurrent = useCallback(() => {
    setTab("notes");
    setNoteSignal((n) => n + 1);
    window.setTimeout(() => {
      document
        .getElementById("lesson-panels")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 70);
  }, []);

  /* ─────────────────────────── Hiệu ứng vòng đời ─────────────────────────── */

  // Đồng bộ tùy chọn giọng đọc / tốc độ đã lưu trên trình duyệt vào ref cho bộ phát.
  useEffect(() => {
    voiceRef.current = voice;
    rateRef.current = rate;
  }, [voice, rate]);

  // Tìm giọng tiếng Việt (hoặc tiếng Anh với tài liệu tiếng Anh) của trình duyệt
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    supportsSpeechRef.current = true;
    const pick = () => {
      try {
        const voices = window.speechSynthesis.getVoices();
        const code = langRef.current === "en" ? "en" : "vi";
        const found =
          voices.find((v) => v.lang?.toLowerCase().startsWith(code)) ??
          voices.find((v) => v.lang?.toLowerCase().startsWith("vi")) ??
          null;
        browserVoiceRef.current = found;
      } catch {
        browserVoiceRef.current = null;
      }
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
    };
  }, []);

  // Cộng dồn thời gian học thực tế khi thầy đang giảng
  useEffect(() => {
    const id = setInterval(() => {
      if (!playingRef.current || document.visibilityState !== "visible") {
        lastAccrualRef.current = 0;
        return;
      }
      const now = performance.now();
      const last = lastAccrualRef.current || now;
      lastAccrualRef.current = now;
      pendingSecondsRef.current += Math.min(2, (now - last) / 1000);
      if (pendingSecondsRef.current >= 5) flushSeconds(5);
    }, 1000);
    return () => clearInterval(id);
  }, [flushSeconds]);

  // Lưu nốt phần thời gian còn lại khi rời trang
  const flushOnLeave = useCallback(() => {
    const whole = Math.floor(pendingSecondsRef.current);
    if (whole > 0) pendingSecondsRef.current -= whole;
    const payload: Record<string, unknown> = {};
    if (whole > 0) payload.addSeconds = whole;
    if (pendingCompleteRef.current) payload.lectureCompleted = true;
    if (Object.keys(payload).length === 0) return;
    try {
      void fetch(`/api/lessons/${lessonIdRef.current}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
        credentials: "same-origin",
      }).catch(() => {
        /* bỏ qua */
      });
    } catch {
      /* bỏ qua */
    }
  }, []);

  useEffect(() => {
    const audioEl = audioRef.current;
    const onPageHide = () => flushOnLeave();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushOnLeave();
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
      playingRef.current = false;
      tokenRef.current += 1;
      cancelAnimationFrame(rafRef.current);
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);
      const audio = audioEl;
      if (audio) {
        try {
          audio.pause();
        } catch {
          /* bỏ qua */
        }
      }
      if (supportsSpeechRef.current) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* bỏ qua */
        }
      }
      try {
        chunkRevokeRef.current();
      } catch {
        /* bỏ qua */
      }
      chunkRevokeRef.current = () => {};
      const pendingPrefetch = prefetchRef.current;
      prefetchRef.current = null;
      if (pendingPrefetch) {
        void pendingPrefetch.promise
          .then((res) => res.revoke())
          .catch(() => {});
      }
      flushOnLeave();
    };
  }, [flushOnLeave]);

  // Phím tắt: Space phát / tạm dừng, ← → chuyển câu
  const actionsRef = useRef({ togglePlay, step });
  useEffect(() => {
    actionsRef.current = { togglePlay, step };
  }, [togglePlay, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (reportOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) {
          return;
        }
      }
      if (e.code === "Space" || e.key === " ") {
        if (
          target &&
          target.closest("button, a, [role='button'], [role='tab'], [role='radio'], summary")
        ) {
          return;
        }
        e.preventDefault();
        actionsRef.current.togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        actionsRef.current.step(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        actionsRef.current.step(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ─────────────────────────── Giao diện ─────────────────────────── */

  const statusNode = playing ? (
    engineMode === "loading" ? (
      <>
        <Loader2 className="size-3 animate-spin text-brand" aria-hidden />
        Đang lấy giọng đọc…
      </>
    ) : engineMode === "speech" ? (
      <>
        <span className="sound-bars text-brand" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        Giọng trình duyệt
      </>
    ) : engineMode === "silent" ? (
      <>
        <span className="sound-bars text-brand" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        Đang chạy phụ đề
      </>
    ) : (
      <>
        <span className="sound-bars text-brand" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        {teacher.role} đang giảng
      </>
    )
  ) : finished ? (
    "Hết bài giảng"
  ) : lectureDone ? (
    "Sẵn sàng ôn lại"
  ) : (
    "Sẵn sàng"
  );

  const hint =
    playing && engineMode === "loading"
      ? { icon: Info, warn: false, text: `${teacher.role} đang lấy giọng đọc cho câu này…` }
      : playing && engineMode === "speech"
        ? {
            icon: TriangleAlert,
            warn: true,
            text: `Giọng đọc máy chủ tạm thời chưa phản hồi — ${teacher.roleLower} đang đọc bằng giọng tiếng Việt có sẵn trên trình duyệt của em.`,
          }
        : playing && engineMode === "silent"
          ? {
              icon: TriangleAlert,
              warn: true,
              text: "Chưa có giọng đọc khả dụng — bài giảng vẫn chạy theo phụ đề và bảng phấn.",
            }
          : {
              icon: Info,
              warn: false,
              text: "Phím tắt: Space phát / tạm dừng • ← → chuyển câu. Tiến độ được tự lưu khi em đang nghe.",
            };
  const HintIcon = hint.icon;

  const playLabel = playing
    ? "Tạm dừng"
    : finished
      ? "Nghe lại từ đầu"
      : progress > 0
        ? "Phát tiếp"
        : `Cho ${teacher.roleLower} giảng bài`;

  return (
    <div className="space-y-4 sm:space-y-5">
      <audio
        ref={audioRef}
        preload="auto"
        onPlaying={handleAudioPlaying}
        onEnded={handleAudioEnded}
        onError={handleAudioError}
        className="hidden"
        aria-hidden
      />

      {/* Đường dẫn + lối tắt kiểm tra */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          href={docHref(lesson.documentId)}
          className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-brand"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{lesson.documentTitle}</span>
        </Link>
        <div className="flex items-center gap-2">
          {lesson.progress.lectureCompleted ? (
            <span className="hidden items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success sm:inline-flex">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Đã nghe xong bài giảng
            </span>
          ) : null}
          {lesson.questionCount > 0 ? (
            <Link
              href={quizHref(lesson.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent/50 bg-accent-soft px-3.5 text-xs font-semibold text-accent-ink transition hover:border-accent"
            >
              <CheckCircle2 className="size-3.5" aria-hidden />
              {lesson.questionCount} câu kiểm tra
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>

      {/* Tiêu đề bài học + chọn mức độ */}
      <header className="flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between lg:gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand sm:text-xs sm:tracking-[0.16em]">
            Bài {lesson.order} / {lesson.totalLessons}
            <span className="max-sm:hidden"> • {lesson.documentTitle}</span>
          </p>
          <h1 className="mt-1 font-serif text-[1.5rem] font-semibold leading-[1.15] tracking-[-0.02em] text-ink sm:mt-1.5 sm:text-[2.05rem]">
            {lesson.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-muted sm:mt-2.5 sm:gap-x-4 sm:gap-y-1.5 sm:text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-3.5" aria-hidden />
              {formatMinutes(lesson.estimatedMinutes)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AudioLines className="size-3.5" aria-hidden />
              {sentences.length} câu giảng
            </span>
            {lesson.pages.length > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" aria-hidden />
                {formatPages(lesson.pages)}
              </span>
            ) : null}
            {lesson.verification ? (
              <span
                className="inline-flex items-center gap-1.5"
                title="Tỉ lệ câu giảng đã được đối chiếu với nội dung gốc trong tài liệu"
              >
                <ShieldCheck className="size-3.5 text-brand" aria-hidden />
                Đối chiếu tài liệu {lesson.verification.score}%
              </span>
            ) : null}
          </div>
        </div>

        <div className="shrink-0">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Gauge className="size-3.5" aria-hidden />
            Mức độ bài giảng
          </span>
          <div
            className="glass-chip mt-1.5 inline-flex rounded-2xl border border-line bg-surface/80 p-1"
            role="group"
            aria-label="Chọn mức độ bài giảng"
          >
            {LEVELS.map((lv) => {
              const active = lesson.level === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => void handleLevel(lv)}
                  disabled={switchingLevel}
                  aria-pressed={active}
                  title={LEVEL_LABELS[lv].hint}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition sm:h-9 sm:px-3.5",
                    active
                      ? "bg-primary text-primary-ink shadow-sm"
                      : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                    switchingLevel && "opacity-70",
                  )}
                >
                  {switchingLevel && active ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : null}
                  {LEVEL_LABELS[lv].label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 hidden text-[11px] leading-relaxed text-muted sm:block">
            {LEVEL_LABELS[lesson.level].hint}
          </p>
        </div>
      </header>

      {/* ───────── Lớp học ───────── */}
      <section
        aria-label={`Lớp học của ${teacher.title}`}
        className="glass-panel overflow-hidden rounded-[24px] p-2 sm:rounded-[28px] sm:p-3.5"
      >
        {/* Thanh tiêu đề nhỏ */}
        <div className="flex items-center justify-between gap-2 px-1.5 pb-2 sm:pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex shrink-0 gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-terra/70" />
              <span className="size-2.5 rounded-full bg-accent/80" />
              <span className="size-2.5 rounded-full bg-brand/70" />
            </span>
            <span className="truncate text-[11.5px] font-semibold text-ink-2 sm:text-xs">
              Lớp học của {teacher.title}
            </span>
          </div>
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted"
            aria-live="polite"
          >
            {statusNode}
          </span>
        </div>

        {/* Sân khấu: bảng phấn + thầy/cô + phụ đề */}
        <div className="wall-surface relative overflow-hidden rounded-[20px] border border-line/60 sm:rounded-[22px]">
          <div className="relative px-2.5 pb-2.5 pt-2.5 sm:px-5 sm:pb-5 sm:pt-5">
            {currentSentence ? (
              <>
                <div className="relative z-10 sm:mr-[22%] lg:mr-[20%]">
                  <MemoBlackboard
                    note={currentSentence.board}
                    noteKey={`${lesson.level}-${currentSentence.id}`}
                    page={currentSentence.page}
                    caption={
                      <div className="flex items-start gap-3.5">
                        <div className="flex shrink-0 flex-col items-start gap-1.5">
                          <span className="rounded-md bg-chalk-accent/15 px-2 py-1 font-hand text-[14px] leading-none text-chalk-accent sm:text-base">
                            {PHASE_LABELS[currentSentence.phase]}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-chalk-muted">
                            <BookOpen className="size-3" aria-hidden />
                            Trang {currentSentence.page}
                          </span>
                        </div>
                        <p className="min-h-[3.25rem] min-w-0 flex-1 text-[0.94rem] font-medium leading-relaxed text-chalk sm:min-h-[3.5rem] sm:text-[1.02rem] lg:text-[1.08rem]">
                          <SubtitleText
                            text={currentSentence.text}
                            progress={progress}
                            active={playing}
                          />
                        </p>
                      </div>
                    }
                  />
                </div>
                {/* Tablet/desktop: thầy/cô đứng bên phải bảng phấn */}
                <MemoTeacher
                  key={`${teacherVariant}-desktop`}
                  decorative
                  variant={teacherVariant}
                  speaking={speaking}
                  gesture={GESTURE_BY_KIND[currentSentence.board.kind] ?? "point"}
                  className="teacher-enter pointer-events-none absolute bottom-0 right-0 z-20 hidden h-[76%] w-auto drop-shadow-[0_16px_18px_rgba(0,0,0,0.25)] sm:block lg:h-[82%]"
                />
                {/* Mobile: bảng phấn trọn chiều ngang, thầy/cô đứng cạnh phụ đề */}
                <div className="relative z-10 mt-2.5 flex items-end gap-2 sm:hidden">
                  <div className="min-w-0 flex-1 rounded-2xl border border-chalk/15 bg-[#03182b]/85 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="rounded-md bg-chalk-accent/15 px-2 py-1 font-hand text-[14px] leading-none text-chalk-accent">
                        {PHASE_LABELS[currentSentence.phase]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-chalk-muted">
                        <BookOpen className="size-3" aria-hidden />
                        Trang {currentSentence.page}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.96rem] font-medium leading-relaxed text-chalk">
                      <SubtitleText text={currentSentence.text} progress={progress} active={playing} />
                    </p>
                  </div>
                  <MemoTeacher
                    key={`${teacherVariant}-mobile`}
                    decorative
                    variant={teacherVariant}
                    speaking={speaking}
                    gesture={GESTURE_BY_KIND[currentSentence.board.kind] ?? "point"}
                    className="teacher-enter pointer-events-none -mb-1 -mr-1 h-[112px] w-auto shrink-0 drop-shadow-[0_12px_16px_rgba(0,0,0,0.22)]"
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-transparent to-black/15"
                  aria-hidden
                />
              </>
            ) : (
              <div className="flex min-h-[200px] items-center justify-center rounded-2xl bg-board px-6 text-center text-sm text-chalk sm:min-h-[240px]">
                Bài giảng này chưa có câu giảng nào.
              </div>
            )}
          </div>
        </div>

        {/* Điều khiển */}
        <div className="px-1 pt-2 sm:px-1.5 sm:pt-3.5">
          {/* Tiến độ từng câu */}
          <div className="flex items-center gap-1" role="group" aria-label="Tiến độ từng câu">
            {sentences.map((s, i) => {
              const state = i < currentIndex ? "done" : i === currentIndex ? "current" : "todo";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(i)}
                  className="group relative -my-2 flex h-11 flex-1 basis-0 touch-manipulation items-center sm:my-0 sm:h-5"
                  aria-label={`Câu ${i + 1}${i === currentIndex ? " (đang học)" : ""}: ${PHASE_LABELS[s.phase]}`}
                  aria-current={i === currentIndex ? "true" : undefined}
                  title={`Câu ${i + 1}: ${PHASE_LABELS[s.phase]}`}
                >
                  <span
                    className={cn(
                      "relative h-2 w-full overflow-hidden rounded-full transition-colors sm:h-1.5",
                      state === "done"
                        ? "bg-primary/65 group-hover:bg-primary"
                        : state === "current"
                          ? "bg-line-strong/70"
                          : "bg-line-strong/70 group-hover:bg-line-strong",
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

          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:mt-2 sm:gap-x-4 sm:gap-y-3">
            {/* Nút phát */}
            <div className="flex items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => step(-1)}
                disabled={currentIndex <= 0}
                className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
                aria-label="Câu trước"
                title="Câu trước (←)"
              >
                <SkipBack className="size-[18px]" aria-hidden />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                disabled={sentences.length === 0}
                className="inline-flex size-13 items-center justify-center rounded-full bg-primary text-primary-ink shadow-[0_12px_24px_-12px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-95 disabled:opacity-50 sm:size-12"
                aria-label={playLabel}
                title={playLabel}
              >
                {playing ? (
                  <Pause className="size-5" fill="currentColor" aria-hidden />
                ) : finished ? (
                  <RotateCcw className="size-5" aria-hidden />
                ) : (
                  <Play className="ml-0.5 size-5" fill="currentColor" aria-hidden />
                )}
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                disabled={currentIndex >= sentences.length - 1}
                className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
                aria-label="Câu sau"
                title="Câu sau (→)"
              >
                <SkipForward className="size-[18px]" aria-hidden />
              </button>
              <span className="mx-1 h-6 w-px bg-line" aria-hidden />
              <button
                type="button"
                onClick={replayCurrent}
                disabled={sentences.length === 0}
                className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-35 sm:size-9"
                aria-label="Nghe lại câu này từ đầu"
                title="Nghe lại câu này từ đầu"
              >
                <RotateCcw className="size-[17px]" aria-hidden />
              </button>
              <span className="ml-1 text-[11.5px] font-medium tabular-nums text-muted sm:ml-1.5 sm:text-xs">
                Câu {sentences.length ? currentIndex + 1 : 0}/{sentences.length}
              </span>
            </div>

            {/* Giọng đọc + tốc độ */}
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-none">
              <div
                className="inline-flex rounded-xl border border-line bg-surface-2 p-0.5"
                role="group"
                aria-label="Chọn giáo viên và giọng đọc"
              >
                {(
                  [
                    { id: "thay", label: "Thầy Minh", title: "Đổi sang thầy Minh — giọng trầm ấm" },
                    { id: "co", label: "Cô My", title: "Đổi sang cô My — giọng trong trẻo" },
                  ] as const
                ).map((v) => {
                  const active = voice === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => changeVoice(v.id)}
                      aria-pressed={active}
                      title={v.title}
                      className={cn(
                        "h-11 rounded-[10px] px-3.5 text-xs font-semibold transition sm:h-8 sm:px-3",
                        active
                          ? "bg-surface text-brand shadow-sm"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
              <div className="relative inline-flex items-center">
                <Gauge
                  className="pointer-events-none absolute left-2.5 size-3.5 text-muted"
                  aria-hidden
                />
                <select
                  value={rate}
                  onChange={(e) => changeRate(Number(e.target.value))}
                  aria-label="Tốc độ đọc"
                  title="Tốc độ đọc"
                  className="h-11 cursor-pointer appearance-none rounded-xl border border-line bg-surface-2 pl-8 pr-7 text-xs font-semibold text-ink-2 outline-none transition hover:border-line-strong focus:border-brand focus:ring-4 focus:ring-brand/10 sm:h-9"
                >
                  {RATES.map((r) => (
                    <option key={r} value={r}>
                      {rateLabel(r)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 size-3.5 text-muted"
                  aria-hidden
                />
              </div>
            </div>
          </div>

          {/* Ghi chú nhanh + báo lỗi + gợi ý */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mt-2.5">
            <p
              className={cn(
                "min-w-0 flex-1 items-start gap-1.5 text-[11px] leading-relaxed",
                hint.warn ? "flex text-accent-hover" : "hidden text-muted sm:flex",
              )}
            >
              <HintIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{hint.text}</span>
            </p>
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-0">
              <button
                type="button"
                onClick={openNotesForCurrent}
                disabled={!currentSentence}
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-40 sm:h-8 sm:px-2.5"
              >
                <StickyNote className="size-3.5" aria-hidden />
                Ghi chú câu này
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                disabled={!currentSentence}
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-muted transition hover:bg-danger-soft hover:text-danger disabled:opacity-40 sm:h-8 sm:px-2.5"
              >
                <Flag className="size-3.5" aria-hidden />
                Báo lỗi
              </button>
            </div>
          </div>
        </div>

        {/* Nghe xong bài giảng */}
        {lectureDone && sentences.length > 0 ? (
          <div className="anim-fade-up mt-3 rounded-2xl border border-success/30 bg-success-soft/70 p-4 sm:mt-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-white">
                  <Check className="size-5" strokeWidth={3} aria-hidden />
                </span>
                <div>
                  <p className="font-serif text-lg font-semibold leading-snug text-ink">
                    {finished
                      ? `${teacher.role} đã giảng xong bài ${lesson.order}!`
                      : `Em đã nghe xong bài giảng của ${teacher.roleLower}`}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">
                    {lesson.questionCount > 0
                      ? `Làm ${lesson.questionCount} câu kiểm tra ngắn để nhớ lâu nhé — câu nào sai, ${teacher.roleLower} tự nhắc em ôn lại sau 1, 3 và 7 ngày.`
                      : "Em có thể chuyển sang bài tiếp theo hoặc ôn lại bài này bất cứ lúc nào."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                {lesson.questionCount > 0 ? (
                  <Link
                    href={quizHref(lesson.id)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover"
                  >
                    {lesson.progress.quizScore !== null ? "Làm lại kiểm tra" : "Làm bài kiểm tra"}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                ) : null}
                {lesson.nextLesson ? (
                  <Link
                    href={lessonHref(lesson.nextLesson.id)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink"
                  >
                    Bài tiếp theo
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* ───────── Bảng nội dung + cột bên ───────── */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <LessonPanels
            lessonId={lesson.id}
            lessonTitle={lesson.title}
            keyPoints={lesson.keyPoints}
            sentences={sentences}
            currentIndex={currentIndex}
            currentSentence={currentSentence}
            initialNotes={initialNotes}
            tab={tab}
            onTabChange={handleTabChange}
            noteSignal={noteSignal}
            onJump={handlePanelJump}
            teacherVariant={teacherVariant}
          />
          <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface/60 px-4 py-3 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>{adaptTeacherText(lesson.disclaimer, teacherVariant)}</span>
          </p>
        </div>

        <LessonSidebar lesson={lesson} lectureDone={lectureDone} teacherLower={teacher.roleLower} />
      </div>

      <ReportModal
        open={reportOpen}
        onClose={closeReport}
        lessonId={lesson.id}
        sentence={currentSentence}
        teacherVariant={teacherVariant}
      />
    </div>
  );
}

/* ─────────────────────────── Cột bên (memo hoá) ─────────────────────────── */

const LessonSidebar = memo(function LessonSidebar({
  lesson,
  lectureDone,
  teacherLower,
}: {
  lesson: LessonDetailDTO;
  lectureDone: boolean;
  teacherLower: "thầy" | "cô";
}) {
  const best = lesson.progress.bestScore;
  const quizTotal = lesson.progress.quizTotal || lesson.questionCount;

  return (
    <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
      {lesson.keyPoints.length > 0 ? (
        <div className="glass-card rounded-[24px] p-5">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
            <Sparkles className="size-3.5" aria-hidden />
            Ghi nhớ nhanh
          </p>
          <h2 className="mt-1.5 font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
            {lesson.keyPoints.length} ý chính của bài
          </h2>
          <ol className="mt-4 space-y-3">
            {lesson.keyPoints.map((kp, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-xs font-bold text-accent-ink">
                  {i + 1}
                </span>
                <span className="text-[13px] leading-relaxed text-ink-2">{kp}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {lesson.questionCount > 0 ? (
        <div className="glass-card rounded-[24px] p-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
            <CheckCircle2 className="size-4.5 text-accent-hover" aria-hidden />
            Kiểm tra cuối bài
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            {lesson.questionCount} câu trắc nghiệm ngắn, giải thích ngay sau mỗi câu. Câu nào sai,{" "}
            {teacherLower} xếp lịch ôn lại sau 1, 3 rồi 7 ngày.
          </p>
          {best !== null ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-bold text-success">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Điểm cao nhất: {best}/{quizTotal}
            </p>
          ) : lesson.progress.lectureCompleted ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink">
              Sẵn sàng làm bài
            </p>
          ) : null}
          <Link
            href={quizHref(lesson.id)}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
          >
            {best !== null ? "Làm lại bài kiểm tra" : lectureDone ? "Làm bài kiểm tra" : "Làm thử bài kiểm tra"}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <p className="mt-2.5 text-center text-[11px] text-muted">
            Không giới hạn thời gian • Làm lại thoải mái
          </p>
        </div>
      ) : null}

      <div className="glass-card rounded-[24px] p-5">
        <h2 className="font-serif text-lg font-semibold text-ink">Thông tin bài giảng</h2>
        <dl className="mt-3.5 space-y-2.5 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-2">Mức độ</dt>
            <dd className="font-semibold text-ink">{LEVEL_LABELS[lesson.level].label}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-2">Số câu giảng</dt>
            <dd className="font-semibold text-ink">{lesson.sentences.length} câu</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-2">Thời lượng ước tính</dt>
            <dd className="font-semibold text-ink">{formatMinutes(lesson.estimatedMinutes)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-2">Trang tài liệu</dt>
            <dd className="text-right font-semibold text-ink">{formatPages(lesson.pages)}</dd>
          </div>
          {lesson.verification ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-2">Đối chiếu tài liệu</dt>
              <dd className="inline-flex items-center gap-1 font-semibold text-success">
                <ShieldCheck className="size-3.5" aria-hidden />
                {lesson.verification.score}%
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {lesson.prevLesson || lesson.nextLesson ? (
        <div className="space-y-2">
          {lesson.prevLesson ? (
            <Link
              href={lessonHref(lesson.prevLesson.id)}
              className="group flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-brand/35 hover:bg-surface-2"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition group-hover:text-brand">
                <ArrowLeft className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Bài trước
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-semibold text-ink-2 group-hover:text-ink">
                  {lesson.prevLesson.title}
                </span>
              </span>
            </Link>
          ) : null}
          {lesson.nextLesson ? (
            <Link
              href={lessonHref(lesson.nextLesson.id)}
              className="group flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-brand/35 hover:bg-surface-2"
            >
              <span className="min-w-0 flex-1 text-right">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Bài tiếp theo
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-semibold text-ink-2 group-hover:text-ink">
                  {lesson.nextLesson.title}
                </span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition group-hover:text-brand">
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </Link>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
});
