import { CalendarClock, FileText, ListChecks, Sparkles } from "lucide-react";
import { Blackboard } from "@/components/blackboard";
import { Teacher } from "@/components/teacher";
import type { BoardNote } from "@/lib/types";

const HERO_BOARD: BoardNote = {
  kind: "point",
  title: "Tế bào là gì?",
  subtitle: "Ý 1 / 3",
  badge: "Từ tài liệu",
  lines: ["Đơn vị cấu trúc và chức năng cơ bản của mọi sinh vật."],
  chips: ["tế bào", "sự sống"],
};

/** Cụm hình minh hoạ lớp học thu nhỏ ở hero trang chủ. */
export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[600px] px-3 pb-10 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
      {/* Tờ tài liệu gốc phía sau */}
      <div className="absolute left-0 top-0 z-0 hidden w-[172px] -rotate-[8deg] rounded-2xl border border-line bg-surface p-3.5 shadow-[0_18px_40px_-22px_rgb(var(--shadow)/0.4)] sm:block lg:-left-5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-terra">
          <FileText className="size-3.5" aria-hidden />
          Tài liệu gốc
        </div>
        <div className="mt-2.5 space-y-1.5" aria-hidden>
          <div className="h-2 w-4/5 rounded-full bg-ink/20" />
          <div className="h-1.5 w-full rounded-full bg-line-strong/70" />
          <div className="h-1.5 w-11/12 rounded-full bg-line-strong/70" />
          <div className="h-1.5 w-3/4 rounded-full bg-line-strong/70" />
          <div className="mt-2 h-2 w-3/5 rounded-full bg-ink/20" />
          <div className="h-1.5 w-full rounded-full bg-line-strong/70" />
          <div className="h-1.5 w-5/6 rounded-full bg-line-strong/70" />
        </div>
        <div className="mt-3 flex items-center gap-1">
          <span className="rounded bg-terra-soft px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-terra">PDF</span>
          <span className="text-[10px] text-muted">12 trang</span>
        </div>
      </div>

      {/* Thẻ lớp học thu nhỏ */}
      <div className="glass-panel relative z-10 mx-auto mt-9 w-[97%] rounded-[30px] p-2.5 sm:mt-11 sm:p-3.5">
        <div className="flex items-center justify-between px-1.5 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-2">
            <span className="flex size-5 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Sparkles className="size-3" aria-hidden />
            </span>
            Thầy Minh đang giảng
          </div>
          <span className="flex h-3 items-end gap-[2.5px] text-brand" aria-hidden>
            <i className="block w-[3px] rounded-full bg-current" style={{ height: "55%", animation: "husc-soundbar .7s ease-in-out infinite" }} />
            <i className="block w-[3px] rounded-full bg-current" style={{ height: "100%", animation: "husc-soundbar .7s ease-in-out .12s infinite" }} />
            <i className="block w-[3px] rounded-full bg-current" style={{ height: "75%", animation: "husc-soundbar .7s ease-in-out .24s infinite" }} />
            <i className="block w-[3px] rounded-full bg-current" style={{ height: "45%", animation: "husc-soundbar .7s ease-in-out .06s infinite" }} />
          </span>
        </div>

        <div className="wall-surface relative overflow-hidden rounded-[22px] border border-line/60">
          <div className="relative px-3 pt-4 sm:px-4 sm:pt-5">
            <div className="relative z-10 mr-[21%]">
              <Blackboard note={HERO_BOARD} noteKey="hero" page={2} compact />
            </div>
            <Teacher
              decorative
              speaking
              gesture="point"
              className="pointer-events-none absolute bottom-0 right-0 z-20 h-[82%] w-auto drop-shadow-[0_18px_20px_rgba(0,0,0,0.25)] sm:h-[88%]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-transparent to-black/15" aria-hidden />
          </div>
          <div className="relative z-30 mt-3 border-t border-white/10 bg-[#082a46]/92 px-4 py-3.5 backdrop-blur sm:px-5">
            <p className="text-[0.9rem] font-medium leading-relaxed text-chalk sm:text-[0.96rem]">
              Câu trả lời nằm ở{" "}
              <span className="rounded-[5px] bg-chalk-accent px-1 py-0.5 font-semibold text-[#2b1b04]">tế bào</span>{" "}
              — đơn vị nhỏ nhất còn giữ được đầy đủ các đặc tính của sự sống.
            </p>
          </div>
        </div>
      </div>

      {/* Huy hiệu nổi */}
      <div className="glass-card anim-float absolute right-0 top-0 z-20 flex items-center gap-2.5 rounded-2xl px-3 py-2.5 sm:-right-1 sm:px-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <ListChecks className="size-4.5" aria-hidden />
        </span>
        <div>
          <p className="text-xs font-bold text-ink sm:text-[13px]">3 câu kiểm tra</p>
          <p className="text-[10px] text-muted sm:text-[11px]">Giải thích ngay khi chọn</p>
        </div>
      </div>

      <div className="glass-card anim-float-slow absolute bottom-0 left-0 z-20 flex items-center gap-2.5 rounded-2xl px-3 py-2.5 sm:bottom-1 sm:left-1 sm:px-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-hover">
          <CalendarClock className="size-4.5" aria-hidden />
        </span>
        <div>
          <p className="text-xs font-bold text-ink sm:text-[13px]">Ôn tập 1 · 3 · 7 ngày</p>
          <p className="text-[10px] text-muted sm:text-[11px]">Tự nhắc đúng lúc cần nhớ</p>
        </div>
      </div>
    </div>
  );
}
