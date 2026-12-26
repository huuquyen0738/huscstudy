"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Backpack,
  Check,
  ChevronDown,
  GraduationCap,
  Info,
  Loader2,
  Monitor,
  Moon,
  Palette,
  Play,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Target,
  Trash2,
  TriangleAlert,
  UserRound,
  Volume2,
  Waves,
} from "lucide-react";
import { Modal } from "@/components/modal";
import { Teacher, teacherRole, type TeacherVariant } from "@/components/teacher";
import { useToast } from "@/components/toast";
import {
  apiSend,
  errorMessage,
  getPreferredRate,
  getPreferredVoice,
  setPreferredRate,
  setPreferredVoice,
  subscribePrefs,
  type PreferredVoice,
} from "@/lib/client";
import {
  LEVEL_COOKIE,
  LEARNER_TYPE_LABELS,
  PUPIL_GRADES,
  STUDENT_YEARS,
} from "@/lib/constants";
import { readThemeChoice, saveThemeChoice, subscribeTheme, type ThemeChoice } from "@/lib/theme";
import { resolveSpeech } from "@/lib/tts-url";
import {
  clearVoiceConfig,
  DEFAULT_VOICE_CONFIG,
  ELEVENLABS_VI_MODEL,
  ELEVENLABS_VI_PRESETS,
  installVietnameseElevenLabsVoices,
  isVoiceConfigActive,
  readVoiceConfig,
  saveVoiceConfig,
  VOICE_DEFAULTS,
  type ClientVoiceProvider,
  type VoiceConfig,
} from "@/lib/voice-client";
import type { LearnerType, UserPublic } from "@/lib/types";
import { cn } from "@/lib/utils";

const VOICE_PROVIDER_OPTIONS: { value: ClientVoiceProvider; label: string; hint: string }[] = [
  { value: "auto", label: "Mặc định", hint: "Giọng có sẵn (máy chủ / Google TTS)" },
  { value: "openai", label: "OpenAI", hint: "gpt-4o-mini-tts — tự nhiên, giàu cảm xúc" },
  { value: "elevenlabs", label: "ElevenLabs", hint: "Giọng Việt tự nhiên — tự cài khi lưu" },
  { value: "gcloud", label: "Google Cloud", hint: "vi-VN-Neural2 — giọng miền Bắc rõ ràng" },
  { value: "azure", label: "Azure Speech", hint: "vi-VN-NamMinh / HoaiMy — ấm áp" },
];

const RATES = [0.8, 1, 1.15, 1.3];
const GOALS = [1, 2, 3, 4, 5, 6];

const GOAL_HINTS: Record<number, string> = {
  1: "Thong thả — một bài mỗi ngày, đều như vắt chanh.",
  2: "Vừa sức — hai bài mỗi ngày, khoảng 10–15 phút.",
  3: "Nghiêm túc — ba bài mỗi ngày, tiến bộ rõ rệt.",
  4: "Chăm chỉ — bốn bài mỗi ngày, rất đáng khen!",
  5: "Rất chăm — năm bài mỗi ngày, nhớ giữ sức nhé.",
  6: "Bứt phá — sáu bài mỗi ngày, giáo viên sẽ theo sát em.",
};

const THEME_OPTIONS: { value: ThemeChoice; label: string; hint: string; icon: typeof Sun }[] = [
  { value: "light", label: "Sáng", hint: "Trang giấy ấm", icon: Sun },
  { value: "dark", label: "Tối", hint: "Dịu mắt buổi đêm", icon: Moon },
  { value: "system", label: "Theo máy", hint: "Tự đổi sáng/tối", icon: Monitor },
];

const PREVIEW_TEXT =
  "Chào em, mình cùng bắt đầu bài học hôm nay nhé. Học kỹ từng ý nhỏ, hiểu sâu cả bài lớn.";

const getServerVoice = (): PreferredVoice => "thay";
const getServerRate = (): number => 1;
const getServerTheme = (): ThemeChoice => "light";

function rateLabel(r: number): string {
  return `${String(r).replace(".", ",")}×`;
}

function profileSubtitle(user: Pick<UserPublic, "learnerType" | "grade" | "major">): string {
  if (user.learnerType === "student") {
    return user.major ? `${user.grade} • ${user.major}` : user.grade;
  }
  return user.grade;
}

function withVietnameseVoices(
  config: VoiceConfig,
  installed: { thay: string; co: string },
  replaceAll: boolean,
): VoiceConfig {
  const model = config.model.trim();
  return {
    ...config,
    provider: "elevenlabs",
    apiKey: config.apiKey.trim(),
    model: !model || model === "eleven_multilingual_v2" ? ELEVENLABS_VI_MODEL : model,
    voiceThay: replaceAll || !config.voiceThay.trim() ? installed.thay : config.voiceThay.trim(),
    voiceCo: replaceAll || !config.voiceCo.trim() ? installed.co : config.voiceCo.trim(),
  };
}

function clearLevelCookie(): void {
  document.cookie = `${LEVEL_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/** Trang cài đặt: hồ sơ, mục tiêu ngày, giọng đọc, giao diện và vùng bắt đầu lại. */
export function SettingsView({ user }: { user: UserPublic }) {
  const router = useRouter();
  const { toast } = useToast();

  /* ───────── Hồ sơ ───────── */
  const [name, setName] = useState(user.name);
  const [learnerType, setLearnerType] = useState<LearnerType>(user.learnerType);
  const [grade, setGrade] = useState(user.grade);
  const [major, setMajor] = useState(user.major);
  const [dailyGoal, setDailyGoal] = useState(user.dailyGoal || 2);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      name: user.name,
      learnerType: user.learnerType,
      grade: user.grade,
      major: user.major,
      dailyGoal: user.dailyGoal || 2,
    }),
  );

  /* ───────── Giọng đọc (đọc từ localStorage, an toàn khi hydration) ───────── */
  const voice = useSyncExternalStore<PreferredVoice>(
    subscribePrefs,
    getPreferredVoice,
    getServerVoice,
  );
  const rate = useSyncExternalStore<number>(subscribePrefs, getPreferredRate, getServerRate);
  const teacherVariant: TeacherVariant = voice === "co" ? "co" : "thay";
  const teacher = teacherRole(teacherVariant);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const previewRevokeRef = useRef<() => void>(() => {});
  const previewTokenRef = useRef(0);

  /* ───────── Giọng AI nâng cao (khoá lưu cục bộ trên thiết bị) ───────── */
  const [voiceCfgState, setVoiceCfgState] = useState<{
    cfg: VoiceConfig;
    loaded: boolean;
  }>({ cfg: DEFAULT_VOICE_CONFIG, loaded: false });
  const [voiceBusy, setVoiceBusy] = useState(false);
  const voiceCfg = voiceCfgState.cfg;
  const voiceCfgLoaded = voiceCfgState.loaded;
  useEffect(() => {
    const id = window.setTimeout(() => {
      setVoiceCfgState({ cfg: readVoiceConfig(), loaded: true });
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const setVoiceCfg = useCallback(
    (updater: VoiceConfig | ((prev: VoiceConfig) => VoiceConfig)) => {
      setVoiceCfgState((prev) => ({
        cfg:
          typeof updater === "function"
            ? (updater as (prev: VoiceConfig) => VoiceConfig)(prev.cfg)
            : updater,
        loaded: true,
      }));
    },
    [],
  );
  const voiceAiActive = isVoiceConfigActive(voiceCfg);
  const voiceDefaults =
    voiceCfg.provider === "auto" ? null : VOICE_DEFAULTS[voiceCfg.provider];

  function updateVoiceCfg(patch: Partial<VoiceConfig>) {
    setVoiceCfg((prev) => ({ ...prev, ...patch }));
  }

  async function handleSaveVoiceCfg() {
    if (voiceBusy) return;
    if (voiceCfg.provider === "auto") {
      clearVoiceConfig();
      setVoiceCfg(DEFAULT_VOICE_CONFIG);
      toast("Đã chuyển về giọng đọc mặc định.", "info");
      return;
    }
    const apiKey = voiceCfg.apiKey.trim();
    if (!apiKey) {
      toast("Em cần nhập khoá API của nhà cung cấp giọng đọc trước khi lưu nhé.", "error");
      return;
    }

    let next: VoiceConfig = {
      ...voiceCfg,
      apiKey,
      region: voiceCfg.region.trim(),
      model: voiceCfg.model.trim(),
      voiceThay: voiceCfg.voiceThay.trim(),
      voiceCo: voiceCfg.voiceCo.trim(),
    };
    const needsViVoices =
      next.provider === "elevenlabs" && (!next.voiceThay || !next.voiceCo);
    if (needsViVoices) {
      setPreviewError(null);
      stopPreview();
      setVoiceBusy(true);
      try {
        const installed = await installVietnameseElevenLabsVoices(apiKey);
        next = withVietnameseVoices(next, installed, false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Chưa cài được giọng Việt ElevenLabs.";
        setPreviewError(msg);
        toast(msg, "error");
        return;
      } finally {
        setVoiceBusy(false);
      }
    }

    setVoiceCfg(next);
    saveVoiceConfig(next);
    toast(
      `Đã lưu giọng ${voiceDefaults?.label ?? "AI"}. Em bấm “Nghe thử giọng đọc” để cảm nhận nhé.`,
      "success",
    );
  }

  async function handleInstallVietnameseVoices() {
    if (voiceBusy) return;
    const apiKey = voiceCfg.apiKey.trim();
    if (!apiKey) {
      toast("Em dán khoá API ElevenLabs (bắt đầu bằng sk_...) trước khi cài nhé.", "error");
      return;
    }
    setPreviewError(null);
    stopPreview();
    setVoiceBusy(true);
    try {
      const installed = await installVietnameseElevenLabsVoices(apiKey);
      const next = withVietnameseVoices({ ...voiceCfg, apiKey }, installed, true);
      setVoiceCfg(next);
      saveVoiceConfig(next);
      toast(
        `Đã cài giọng Việt ElevenLabs (${ELEVENLABS_VI_PRESETS.thay.teacher} · ${ELEVENLABS_VI_PRESETS.co.teacher}) và lưu cấu hình. Em bấm “Nghe thử giọng đọc” nhé.`,
        "success",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Chưa cài được giọng Việt ElevenLabs.";
      setPreviewError(msg);
      toast(msg, "error");
    } finally {
      setVoiceBusy(false);
    }
  }

  function handleUseElevenLabsMultilingual() {
    if (voiceBusy) return;
    const apiKey = voiceCfg.apiKey.trim();
    if (!apiKey) {
      toast("Em dán khoá API ElevenLabs (bắt đầu bằng sk_...) trước khi lưu nhé.", "error");
      return;
    }
    stopPreview();
    const next: VoiceConfig = {
      provider: "elevenlabs",
      apiKey,
      region: "",
      model: ELEVENLABS_VI_MODEL,
      voiceThay: VOICE_DEFAULTS.elevenlabs.thay,
      voiceCo: VOICE_DEFAULTS.elevenlabs.co,
    };
    setVoiceCfg(next);
    saveVoiceConfig(next);
    setPreviewError(null);
    toast(
      "Đã lưu giọng đa ngôn ngữ ElevenLabs (George · Sarah). Em bấm “Nghe thử giọng đọc” nhé — giọng đọc tiếng Việt có thể còn dấu giọng tiếng Anh nhẹ.",
      "success",
    );
  }

  function handleClearVoiceCfg() {
    clearVoiceConfig();
    setVoiceCfg(DEFAULT_VOICE_CONFIG);
    setPreviewError(null);
    toast("Đã xoá cấu hình giọng nâng cao khỏi thiết bị này.", "info");
  }

  /* ───────── Giao diện ───────── */
  const theme = useSyncExternalStore<ThemeChoice>(subscribeTheme, readThemeChoice, getServerTheme);

  /* ───────── Xoá hồ sơ ───────── */
  const [resetOpen, setResetOpen] = useState(false);
  const [resetAck, setResetAck] = useState(false);
  const [resetting, setResetting] = useState(false);

  const stopPreview = useCallback(() => {
    previewTokenRef.current += 1;
    const revoke = previewRevokeRef.current;
    previewRevokeRef.current = () => {};
    try {
      revoke();
    } catch {
      /* bỏ qua */
    }
    const audio = previewRef.current;
    previewRef.current = null;
    if (audio) {
      try {
        audio.pause();
        audio.src = "";
      } catch {
        /* bỏ qua */
      }
    }
    setPreviewing(false);
  }, []);

  useEffect(() => {
    return () => {
      previewTokenRef.current += 1;
      const revoke = previewRevokeRef.current;
      previewRevokeRef.current = () => {};
      try {
        revoke();
      } catch {
        /* bỏ qua */
      }
      const audio = previewRef.current;
      previewRef.current = null;
      if (audio) {
        try {
          audio.pause();
        } catch {
          /* bỏ qua */
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* bỏ qua */
        }
      }
    };
  }, []);

  const snapshot = JSON.stringify({ name, learnerType, grade, major, dailyGoal });
  const profileDirty = snapshot !== savedSnapshot;

  function chooseType(type: LearnerType) {
    if (type === learnerType) return;
    setLearnerType(type);
    setProfileError(null);
    if (type === "pupil") {
      setGrade((PUPIL_GRADES as readonly string[]).includes(grade) ? grade : "Lớp 10");
      setMajor("");
    } else {
      setGrade((STUDENT_YEARS as readonly string[]).includes(grade) ? grade : "Năm 1");
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (savingProfile) return;
    setProfileError(null);

    const cleanName = name.replace(/\s+/g, " ").trim();
    if (cleanName.length < 2) {
      setProfileError("Họ tên cần ít nhất 2 ký tự em nhé.");
      return;
    }
    if (learnerType === "student" && major.trim().length < 2) {
      setProfileError(`Em nhập giúp ${teacher.roleLower} ngành học của mình nhé (ít nhất 2 ký tự).`);
      return;
    }

    const payload = {
      name: cleanName,
      learnerType,
      grade,
      major: learnerType === "student" ? major.replace(/\s+/g, " ").trim() : "",
      dailyGoal,
    };

    setSavingProfile(true);
    try {
      const res = await apiSend<{ user: UserPublic }>("/api/profile", "PATCH", payload);
      const next = res.user;
      setName(next.name);
      setLearnerType(next.learnerType);
      setGrade(next.grade);
      setMajor(next.major);
      setDailyGoal(next.dailyGoal || 2);
      setSavedSnapshot(
        JSON.stringify({
          name: next.name,
          learnerType: next.learnerType,
          grade: next.grade,
          major: next.major,
          dailyGoal: next.dailyGoal || 2,
        }),
      );
      toast(`${teacher.role} đã lưu thay đổi hồ sơ của em.`, "success");
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err);
      setProfileError(msg);
      toast(msg, "error");
    } finally {
      setSavingProfile(false);
    }
  }

  function chooseVoice(next: PreferredVoice) {
    if (next === voice) return;
    stopPreview();
    setPreviewError(null);
    setPreferredVoice(next);
  }

  function chooseRate(next: number) {
    if (next === rate) return;
    stopPreview();
    setPreviewError(null);
    setPreferredRate(next);
  }

  async function handlePreview() {
    if (previewing) {
      stopPreview();
      return;
    }
    setPreviewError(null);
    stopPreview();
    const token = previewTokenRef.current;
    setPreviewing(true);
    try {
      const speech = await resolveSpeech(PREVIEW_TEXT, voice, "vi");
      if (token !== previewTokenRef.current) {
        speech.revoke();
        return;
      }
      if (speech.urls.length === 0) {
        speech.revoke();
        setPreviewing(false);
        setPreviewError(`Chưa lấy được giọng đọc để nghe thử. Em thử lại giúp ${teacher.roleLower} nhé.`);
        return;
      }
      if (speech.fallbackReason) setPreviewError(speech.fallbackReason);
      previewRevokeRef.current = speech.revoke;
      const audio = new Audio(speech.urls[0]);
      previewRef.current = audio;
      audio.playbackRate = Math.min(2, Math.max(0.5, rate));
      audio.onended = () => {
        if (previewRef.current === audio) {
          previewRef.current = null;
          speech.revoke();
          previewRevokeRef.current = () => {};
          setPreviewing(false);
        }
      };
      audio.onerror = () => {
        if (previewRef.current === audio) {
          previewRef.current = null;
          speech.revoke();
          previewRevokeRef.current = () => {};
          setPreviewing(false);
          setPreviewError(
            `Chưa nghe thử được giọng đọc máy chủ. Trong lớp học, ${teacher.roleLower} sẽ tự chuyển sang giọng tiếng Việt có sẵn trên trình duyệt của em.`,
          );
        }
      };
      await audio.play();
    } catch (err) {
      if (token !== previewTokenRef.current) return;
      if (previewRef.current) {
        stopPreview();
      }
      const message =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Trình duyệt chưa cho phát âm thanh. Em thử bấm lại, hoặc kiểm tra loa của máy nhé."
          : "Chưa phát được giọng đọc. Em kiểm tra khoá API / kết nối mạng rồi thử lại nhé.";
      setPreviewError(message);
    }
  }

  function chooseTheme(next: ThemeChoice) {
    saveThemeChoice(next);
  }

  function closeReset() {
    if (resetting) return;
    setResetOpen(false);
  }

  async function handleReset() {
    if (resetting || !resetAck) return;
    setResetting(true);
    try {
      await apiSend("/api/profile", "DELETE");
      stopPreview();
      try {
        window.localStorage.removeItem("husc-voice");
        window.localStorage.removeItem("husc-rate");
      } catch {
        /* bỏ qua */
      }
      clearLevelCookie();
      toast("Hồ sơ đã được xoá. Mình bắt đầu lại từ khảo sát ngắn nhé!", "info");
      router.replace("/bat-dau");
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
      setResetting(false);
    }
  }

  const gradeOptions = learnerType === "pupil" ? PUPIL_GRADES : STUDENT_YEARS;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* ───────── Tiêu đề ───────── */}
      <header>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          <SlidersHorizontal className="size-3.5" aria-hidden />
          Góc của em
        </p>
        <h1 className="mt-1.5 font-serif text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[2.25rem]">
          Cài đặt
        </h1>
        <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-2">
          Chỉnh hồ sơ, mục tiêu mỗi ngày, giọng {teacher.roleLower} đọc và giao diện sao cho hợp với
          em nhất. Mọi thay đổi được lưu ngay trên EduFlow của em.
        </p>
      </header>

      {/* ───────── Tóm tắt hồ sơ ───────── */}
      <section className="glass-card flex flex-col gap-4 rounded-[24px] p-4.5 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-base font-bold text-accent-ink">
            {learnerType === "student" ? (
              <GraduationCap className="size-5.5" aria-hidden />
            ) : (
              <Backpack className="size-5.5" aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-semibold leading-snug text-ink">
              {user.name}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-ink-2">
              {LEARNER_TYPE_LABELS[user.learnerType]} • {profileSubtitle(user)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="rounded-full bg-brand-soft px-3 py-1.5 text-brand">
            Mục tiêu {user.dailyGoal || 2} bài/ngày
          </span>
          <span className="rounded-full bg-brand-soft px-3 py-1.5 text-brand">
            Miễn phí • Không giới hạn lượt tải
          </span>
        </div>
      </section>

      {/* ───────── 1. Hồ sơ học tập ───────── */}
      <form
        onSubmit={handleSaveProfile}
        noValidate
        className="glass-card rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <UserRound className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
              Hồ sơ học tập
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
              {teacher.role} dùng những thông tin này để gọi đúng tên em và chọn ví dụ vừa sức.
            </p>
          </div>
        </div>

        {profileError ? (
          <div
            role="alert"
            className="anim-fade-in mt-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="leading-relaxed">{profileError}</span>
          </div>
        ) : null}

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {/* Họ tên */}
          <div className="sm:col-span-2">
            <label htmlFor="settings-name" className="text-sm font-semibold text-ink">
              Họ và tên của em
            </label>
            <input
              id="settings-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setProfileError(null);
              }}
              placeholder="Ví dụ: Nguyễn Minh Anh"
              className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-[0.98rem] font-medium outline-none transition placeholder:font-normal focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12"
            />
          </div>

          {/* Loại người học */}
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-semibold text-ink">Em đang là…</legend>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    value: "pupil" as LearnerType,
                    label: "Học sinh",
                    hint: "THCS & THPT • Lớp 6 – 12",
                    icon: Backpack,
                  },
                  {
                    value: "student" as LearnerType,
                    label: "Sinh viên",
                    hint: "Cao đẳng & Đại học",
                    icon: GraduationCap,
                  },
                ] as const
              ).map((opt) => {
                const selected = learnerType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => chooseType(opt.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-200",
                      selected
                        ? "border-brand bg-brand-soft shadow-[0_10px_24px_-16px_rgb(var(--shadow)/0.5)]"
                        : "border-line bg-surface-2 hover:border-line-strong hover:bg-surface",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl transition",
                        selected ? "bg-primary text-primary-ink" : "bg-surface text-brand",
                      )}
                    >
                      <opt.icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.95rem] font-semibold text-ink">
                        {opt.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">{opt.hint}</span>
                    </span>
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                        selected ? "border-brand bg-brand text-surface" : "border-line-strong",
                      )}
                      aria-hidden
                    >
                      {selected ? <Check className="size-3" strokeWidth={3.2} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Lớp / năm */}
          <div className={learnerType === "student" ? "" : "sm:col-span-2"}>
            <p className="text-sm font-semibold text-ink">
              {learnerType === "pupil" ? "Em đang học lớp mấy?" : "Em đang học năm thứ mấy?"}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {gradeOptions.map((g) => {
                const selected = grade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGrade(g);
                      setProfileError(null);
                    }}
                    aria-pressed={selected}
                    className={cn(
                      "h-10 rounded-full border px-4 text-sm font-semibold transition",
                      selected
                        ? "border-primary bg-primary text-primary-ink shadow-sm"
                        : "border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:bg-surface",
                    )}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ngành */}
          {learnerType === "student" ? (
            <div>
              <label htmlFor="settings-major" className="text-sm font-semibold text-ink">
                Ngành học của em
              </label>
              <input
                id="settings-major"
                name="major"
                type="text"
                maxLength={60}
                value={major}
                onChange={(e) => {
                  setMajor(e.target.value);
                  setProfileError(null);
                }}
                placeholder="Ví dụ: Công nghệ thông tin"
                className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-[0.98rem] font-medium outline-none transition placeholder:font-normal focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12"
              />
            </div>
          ) : null}
        </div>

        {/* Mục tiêu mỗi ngày */}
        <div className="mt-6 rounded-2xl border border-line bg-surface-2/60 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
              <Target className="size-4.5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">Mục tiêu mỗi ngày</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Em muốn học bao nhiêu bài mỗi ngày? {teacher.role} sẽ nhắc nhẹ trên trang Tiến độ.
              </p>
            </div>
          </div>
          <div className="mt-3.5 flex flex-wrap gap-2" role="group" aria-label="Mục tiêu bài mỗi ngày">
            {GOALS.map((g) => {
              const selected = dailyGoal === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDailyGoal(g)}
                  aria-pressed={selected}
                  className={cn(
                    "h-11 min-w-[68px] rounded-xl border px-3 text-sm font-semibold transition",
                    selected
                      ? "border-primary bg-primary text-primary-ink shadow-sm"
                      : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
                  )}
                >
                  {g} bài
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs font-medium text-ink-2">
            {GOAL_HINTS[dailyGoal] ?? GOAL_HINTS[2]}
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted" aria-live="polite">
            {profileDirty ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-accent-hover">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                Em có thay đổi chưa lưu.
              </span>
            ) : (
              "Hồ sơ đã được lưu."
            )}
          </p>
          <button
            type="submit"
            disabled={savingProfile || !profileDirty}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink shadow-[0_12px_22px_-14px_rgba(9, 86, 158,0.9)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {savingProfile ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            Lưu thay đổi
          </button>
        </div>
      </form>

      {/* ───────── 2. Giọng đọc & âm thanh ───────── */}
      <section className="glass-card rounded-[28px] p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Volume2 className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
              Giọng đọc &amp; âm thanh
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
              Chọn thầy Minh hoặc cô My — nhân vật trong lớp học, lời xưng hô và giọng đọc sẽ đổi
              theo. Tốc độ em chọn được áp dụng cho cả hai.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <fieldset>
            <legend className="text-sm font-semibold text-ink">Giọng đọc</legend>
            <div className="mt-2.5 grid gap-2.5">
              {(
                [
                  {
                    id: "thay" as PreferredVoice,
                    label: "Thầy Minh",
                    hint: "Nhân vật thầy giáo áo vest xanh — giọng trầm ấm, chậm rãi",
                  },
                  {
                    id: "co" as PreferredVoice,
                    label: "Cô My",
                    hint: "Nhân vật cô giáo áo vest hồng — giọng trong trẻo, nhẹ nhàng",
                  },
                ] as const
              ).map((v) => {
                const selected = voice === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => chooseVoice(v.id)}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition",
                      selected
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-surface-2 hover:border-line-strong hover:bg-surface",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                        selected ? "border-brand bg-brand text-surface" : "border-line-strong",
                      )}
                      aria-hidden
                    >
                      {selected ? <Check className="size-3" strokeWidth={3.2} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{v.label}</span>
                      <span className="mt-0.5 block text-xs text-muted">{v.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="settings-rate" className="text-sm font-semibold text-ink">
              Tốc độ đọc
            </label>
            <div className="relative mt-2.5">
              <select
                id="settings-rate"
                value={rate}
                onChange={(e) => chooseRate(Number(e.target.value))}
                className="h-12 w-full cursor-pointer appearance-none rounded-2xl border border-line bg-surface-2 pl-4 pr-10 text-[0.95rem] font-semibold text-ink outline-none transition hover:border-line-strong focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12"
              >
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {rateLabel(r)}
                    {r === 1 ? " — chuẩn" : r < 1 ? " — chậm rãi" : " — nhanh hơn"}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Em có thể đổi nhanh giáo viên và tốc độ đọc ngay trong lớp học mà không cần quay lại đây.
            </p>

            {/* Xem trước nhân vật sẽ dạy */}
            <div className="glass-chip mt-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-brand-soft/80 to-surface-2 p-3">
              <div className="wall-surface flex h-[132px] w-[104px] shrink-0 items-end justify-center overflow-hidden rounded-xl border border-line/70 pt-2">
                <Teacher
                  key={teacherVariant}
                  variant={teacherVariant}
                  gesture={previewing ? "wave" : "rest"}
                  speaking={previewing}
                  title={teacher.title}
                  className="teacher-enter h-[112px] w-auto drop-shadow-[0_10px_10px_rgba(0,0,0,0.22)]"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
                  Nhân vật đang chọn
                </p>
                <p className="mt-1 font-serif text-lg font-semibold leading-tight text-ink">
                  {teacher.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">
                  {teacherVariant === "co"
                    ? "Cô sẽ đứng lớp, đọc bài bằng giọng trong trẻo và xưng “cô” khi trò chuyện cùng em."
                    : "Thầy sẽ đứng lớp, đọc bài bằng giọng trầm ấm và xưng “thầy” khi trò chuyện cùng em."}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => void handlePreview()}
                className={cn(
                  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.99]",
                  previewing
                    ? "border border-line bg-surface-2 text-ink"
                    : "border border-brand/40 bg-brand-soft text-brand hover:border-brand",
                )}
              >
                {previewing ? (
                  <>
                    <Square className="size-3.5" fill="currentColor" aria-hidden />
                    Dừng nghe thử
                  </>
                ) : (
                  <>
                    <Play className="size-4" fill="currentColor" aria-hidden />
                    Nghe thử giọng đọc
                  </>
                )}
              </button>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {previewing
                    ? `${teacher.role} đang đọc thử…`
                    : "Nếu máy chủ giọng đọc tạm thời không phản hồi, lớp học sẽ tự chuyển sang giọng tiếng Việt của trình duyệt."}
                </span>
              </p>
            </div>
          </div>
        </div>

        <details className="group mt-6 rounded-2xl border border-line bg-surface-2/70 p-4 open:bg-surface-2 sm:p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Sparkles className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">
                  Giọng AI tự nhiên hơn (tuỳ chọn)
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {voiceCfgLoaded && voiceAiActive && voiceDefaults
                    ? `Đang dùng: ${voiceDefaults.label} · ${VOICE_PROVIDER_OPTIONS.find((p) => p.value === voiceCfg.provider)?.hint ?? ""}`
                    : "OpenAI · ElevenLabs · Google Cloud · Azure — dùng khoá riêng của em"}
                </span>
              </span>
            </span>
            <ChevronDown
              className="size-4 shrink-0 text-muted transition group-open:rotate-180"
              aria-hidden
            />
          </summary>

          <div className="mt-4 grid gap-4 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-ink-2">
              Mặc định EduFlow dùng giọng đọc có sẵn (miễn phí, không cần khoá). Nếu em muốn giọng đọc tự
              nhiên, giàu cảm xúc hơn, em chọn nhà cung cấp và dán khoá API cá nhân vào đây. Khoá chỉ được
              lưu trong trình duyệt trên thiết bị này, không gửi lên máy chủ EduFlow.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Nhà cung cấp
                <span className="relative">
                  <select
                    value={voiceCfg.provider}
                    onChange={(e) => {
                      const provider = e.target.value as ClientVoiceProvider;
                      const defaults = provider === "auto" ? null : VOICE_DEFAULTS[provider];
                      updateVoiceCfg({
                        provider,
                        apiKey: "",
                        region: defaults?.region ?? "",
                        model: "",
                        voiceThay: "",
                        voiceCo: "",
                      });
                    }}
                    className="h-12 w-full cursor-pointer appearance-none rounded-2xl border border-line bg-surface pl-4 pr-10 text-[0.95rem] font-medium text-ink outline-none transition hover:border-line-strong focus:border-brand focus:ring-4 focus:ring-brand/12"
                  >
                    {VOICE_PROVIDER_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label} — {p.hint}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
                    aria-hidden
                  />
                </span>
              </label>

              {voiceCfg.provider !== "auto" ? (
                <label className="grid gap-1.5 text-sm font-semibold text-ink">
                  Khoá API
                  <input
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={voiceCfg.apiKey}
                    onChange={(e) => updateVoiceCfg({ apiKey: e.target.value })}
                    placeholder="Dán khoá API của em vào đây"
                    className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[0.95rem] font-medium text-ink outline-none transition placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/12"
                  />
                </label>
              ) : null}
            </div>

            {voiceCfg.provider === "elevenlabs" ? (
              <div className="rounded-2xl border border-brand/25 bg-brand-soft/45 p-3.5 sm:p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                  Giọng Việt tự nhiên có sẵn
                </p>
                <div className="mt-2 grid gap-2 text-xs leading-relaxed text-ink-2 sm:grid-cols-2">
                  {(["thay", "co"] as const).map((role) => {
                    const preset = ELEVENLABS_VI_PRESETS[role];
                    return (
                      <div key={role} className="rounded-xl bg-surface/75 px-3 py-2">
                        <span className="block text-[13px] font-semibold text-ink">
                          {preset.teacher}
                        </span>
                        <span className="mt-0.5 block">
                          {preset.label} · {preset.accent}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleInstallVietnameseVoices()}
                    disabled={voiceBusy || !voiceCfg.apiKey.trim()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-brand/40 bg-surface px-4 text-sm font-semibold text-brand transition hover:border-brand active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {voiceBusy ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Sparkles className="size-4" aria-hidden />
                    )}
                    {voiceBusy ? "Đang cài giọng Việt…" : "Cài giọng Việt tự nhiên"}
                  </button>
                  <span className="text-[11px] leading-relaxed text-muted">
                    Tự thêm 2 giọng vào tài khoản ElevenLabs, điền voice ID và lưu cấu hình. Cần gói
                    Starter trở lên và khoá có quyền Voices (Read &amp; Write).
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-brand/15 pt-3">
                  <button
                    type="button"
                    onClick={handleUseElevenLabsMultilingual}
                    disabled={voiceBusy || !voiceCfg.apiKey.trim()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Waves className="size-4" aria-hidden />
                    Dùng giọng đa ngôn ngữ có sẵn
                  </button>
                  <span className="text-[11px] leading-relaxed text-muted">
                    George · Sarah — chạy được với gói Free; đọc tiếng Việt nhưng có thể còn dấu giọng
                    tiếng Anh nhẹ.
                  </span>
                </div>
              </div>
            ) : null}

            {voiceCfg.provider !== "auto" && voiceDefaults ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {voiceCfg.provider === "azure" ? (
                    <label className="grid gap-1.5 text-sm font-semibold text-ink">
                      Vùng (region)
                      <input
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={voiceCfg.region}
                        onChange={(e) => updateVoiceCfg({ region: e.target.value })}
                        placeholder={voiceDefaults.region || "southeastasia"}
                        className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[0.95rem] font-medium text-ink outline-none transition placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/12"
                      />
                    </label>
                  ) : null}
                  {voiceCfg.provider === "openai" || voiceCfg.provider === "elevenlabs" ? (
                    <label className="grid gap-1.5 text-sm font-semibold text-ink">
                      Model
                      <input
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={voiceCfg.model}
                        onChange={(e) => updateVoiceCfg({ model: e.target.value })}
                        placeholder={voiceDefaults.model}
                        className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[0.95rem] font-medium text-ink outline-none transition placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/12"
                      />
                    </label>
                  ) : null}
                  <label className="grid gap-1.5 text-sm font-semibold text-ink">
                    Giọng thầy (voice ID)
                    <input
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={voiceCfg.voiceThay}
                      onChange={(e) => updateVoiceCfg({ voiceThay: e.target.value })}
                      placeholder={
                        voiceCfg.provider === "elevenlabs"
                          ? "Để trống — tự cài Trung Caha"
                          : voiceDefaults.thay
                      }
                      className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[0.95rem] font-medium text-ink outline-none transition placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/12"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-ink">
                    Giọng cô (voice ID)
                    <input
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={voiceCfg.voiceCo}
                      onChange={(e) => updateVoiceCfg({ voiceCo: e.target.value })}
                      placeholder={
                        voiceCfg.provider === "elevenlabs"
                          ? "Để trống — tự cài Kiều Linh"
                          : voiceDefaults.co
                      }
                      className="h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[0.95rem] font-medium text-ink outline-none transition placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/12"
                    />
                  </label>
                </div>
                <p className="text-[11px] leading-relaxed text-muted">
                  {voiceCfg.provider === "elevenlabs"
                    ? "Để trống ô giọng, EduFlow sẽ tự cài giọng Việt vào tài khoản ElevenLabs của em khi lưu. "
                    : "Để trống các ô giọng / model để dùng mặc định gợi ý. "}
                  Lớp học sẽ tự quay về giọng mặc định nếu nhà cung cấp báo lỗi hoặc hết hạn khoá.
                  {voiceCfg.provider === "gcloud"
                    ? " Với Google Cloud, em cần bật Cloud Text-to-Speech API và cho phép khoá gọi từ trình duyệt."
                    : ""}
                  {voiceCfg.provider === "elevenlabs"
                    ? " Gói Free của ElevenLabs chưa dùng được giọng thư viện (giọng Việt) qua API — cần gói Starter trở lên; có thể bấm “Dùng giọng đa ngôn ngữ có sẵn” để thử với gói Free. Khoá hợp lệ bắt đầu bằng sk_..., cần quyền Text to Speech (và Voices Read & Write để tự cài giọng); Key ID 64 ký tự không gọi được API."
                    : ""}
                </p>
              </>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleSaveVoiceCfg()}
                disabled={
                  voiceBusy || (voiceCfg.provider !== "auto" && !voiceCfg.apiKey.trim())
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_12px_24px_-14px_rgba(9,86,158,0.85)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {voiceBusy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Save className="size-4" aria-hidden />
                )}
                {voiceBusy ? "Đang cài giọng Việt…" : "Lưu giọng nâng cao"}
              </button>
              <button
                type="button"
                onClick={handleClearVoiceCfg}
                disabled={voiceBusy || (!voiceAiActive && voiceCfg.provider === "auto")}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-4" aria-hidden />
                Xoá cấu hình
              </button>
            </div>
          </div>
        </details>

        {previewError ? (
          <div
            role="alert"
            className="anim-fade-in mt-4 flex items-start gap-2.5 rounded-2xl border border-accent/40 bg-accent-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-hover" aria-hidden />
            <span>{previewError}</span>
          </div>
        ) : null}
      </section>

      {/* ───────── 3. Giao diện ───────── */}
      <section className="glass-card rounded-[28px] p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
            <Palette className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
              Giao diện
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
              Chọn tông màu em thích. Bảng phấn trong lớp học luôn giữ màu xanh cổ điển để chữ phấn
              dễ đọc.
            </p>
          </div>
        </div>

        <div
          className="mt-6 grid gap-3 sm:grid-cols-3"
          role="radiogroup"
          aria-label="Chọn giao diện"
        >
          {THEME_OPTIONS.map((opt) => {
            const selected = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => chooseTheme(opt.value)}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition",
                  selected
                    ? "border-brand bg-brand-soft"
                    : "border-line bg-surface-2 hover:border-line-strong hover:bg-surface",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl transition",
                    selected ? "bg-primary text-primary-ink" : "bg-surface text-brand",
                  )}
                >
                  <opt.icon className="size-4.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{opt.label}</span>
                  <span className="mt-0.5 block text-xs text-muted">{opt.hint}</span>
                </span>
                {selected ? (
                  <Check className="size-4 shrink-0 text-brand" strokeWidth={3} aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* ───────── 4. Về tài khoản & dữ liệu ───────── */}
      <section className="glass-card rounded-[28px] p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
              Tài khoản &amp; dữ liệu của em
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
              EduFlow không cần đăng nhập, không có mật khẩu. Hồ sơ của em được tạo từ khảo sát
              ngắn và gắn với trình duyệt này bằng một cookie nhỏ.
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5 text-[13px] leading-relaxed text-ink-2">
          {[
            "Tài liệu em tải lên, bài giảng, ghi chú và tiến độ được lưu trên EduFlow của em.",
            "Không có email, số điện thoại hay mật khẩu nào được yêu cầu.",
            "Nếu xoá dữ liệu trình duyệt hoặc mở trên thiết bị khác, em sẽ bắt đầu lại từ khảo sát ngắn.",
          ].map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2.8} aria-hidden />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 rounded-2xl border border-danger/25 bg-danger-soft/40 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Bắt đầu lại từ khảo sát</p>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-2">
                Xoá hồ sơ hiện tại cùng toàn bộ tài liệu, bài giảng, tiến độ, ghi chú và lịch ôn
                tập. Sau đó em sẽ điền khảo sát ngắn như lần đầu và nhận lại 2 tài liệu mẫu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetAck(false);
                setResetOpen(true);
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-danger/40 bg-surface px-4 text-sm font-semibold text-danger transition hover:bg-danger hover:text-white"
            >
              <Trash2 className="size-4" aria-hidden />
              Xoá hồ sơ &amp; bắt đầu lại
            </button>
          </div>
        </div>
      </section>

      <p className="text-center text-[11px] text-muted">
        EduFlow • Học tập theo một lộ trình liền mạch • {teacher.title} đồng hành cùng em mỗi
        ngày.
      </p>

      {/* ───────── Hộp thoại xác nhận xoá ───────── */}
      <Modal
        open={resetOpen}
        onClose={closeReset}
        title="Xoá hồ sơ và bắt đầu lại?"
        description={`${teacher.role} sẽ xoá vĩnh viễn dữ liệu học tập hiện tại của em. Không thể hoàn tác.`}
        className="max-w-lg"
      >
        <div className="rounded-2xl border border-danger/25 bg-danger-soft/50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
          <p className="font-semibold text-ink">Những gì sẽ bị xoá:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Hồ sơ và toàn bộ tài liệu em đã tải lên (kể cả tài liệu mẫu).</li>
            <li>Bài giảng, câu hỏi kiểm tra, ghi chú và báo lỗi đã gửi.</li>
            <li>Tiến độ học, điểm số và lịch ôn tập 1 – 3 – 7 ngày.</li>
          </ul>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line bg-surface-2 px-3.5 py-3">
          <input
            type="checkbox"
            checked={resetAck}
            onChange={(e) => setResetAck(e.target.checked)}
            disabled={resetting}
            className="mt-0.5 size-4.5 shrink-0 accent-[var(--danger)]"
          />
          <span className="text-[13px] leading-relaxed text-ink-2">
            Em đã hiểu và đồng ý xoá toàn bộ dữ liệu học tập hiện tại.
          </span>
        </label>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={closeReset}
            disabled={resetting}
            className="h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            Giữ lại hồ sơ
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={resetting || !resetAck}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--danger)] px-4 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {resetting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-4" aria-hidden />
            )}
            Xoá vĩnh viễn &amp; làm lại khảo sát
          </button>
        </div>
      </Modal>
    </div>
  );
}
