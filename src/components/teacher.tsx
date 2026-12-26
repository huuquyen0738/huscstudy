"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { getPreferredVoice, subscribePrefs } from "@/lib/client";
import { cn } from "@/lib/utils";

export type TeacherGesture = "rest" | "point" | "wave" | "open" | "think";
export type TeacherVariant = "thay" | "co";

const getServerVoice = (): TeacherVariant => "thay";

/** Giáo viên người học đang chọn trên trình duyệt (thầy Minh mặc định / cô My). */
export function useTeacherVariant(): TeacherVariant {
  const voice = useSyncExternalStore(subscribePrefs, getPreferredVoice, getServerVoice);
  return voice === "co" ? "co" : "thay";
}

/**
 * Góc xoay cánh tay quanh khớp vai cho từng cử chỉ.
 * `tay-phai` là cánh tay giơ cao (thầy cầm bút đỏ chỉ bảng, cô vẫy tay chào),
 * `tay-trai` là tay ôm sách. Góc giữ nhỏ để bàn tay luôn nằm gọn trong khung.
 */
const RIGHT_ARM_ANGLE: Record<TeacherGesture, number> = {
  rest: 0,
  open: 4,
  point: 9,
  think: -10,
  wave: 0,
};
const LEFT_ARM_ANGLE: Record<TeacherGesture, number> = {
  rest: 0,
  open: -5,
  point: 2,
  think: -4,
  wave: -3,
};

const MOUTH_PIVOT = { x: 200, y: 193 };
const idleMouth = `translate(${MOUTH_PIVOT.x} ${MOUTH_PIVOT.y}) scale(1 1) translate(${-MOUTH_PIVOT.x} ${-MOUTH_PIVOT.y})`;

export function teacherRole(variant: TeacherVariant): {
  role: "Thầy" | "Cô";
  roleLower: "thầy" | "cô";
  title: string;
} {
  return variant === "co"
    ? { role: "Cô", roleLower: "cô", title: "Cô My" }
    : { role: "Thầy", roleLower: "thầy", title: "Thầy Minh" };
}

/**
 * Giáo viên EduFlow — nhân vật minh hoạ SVG (viewBox 400×640), hai phiên bản:
 * - `thay`: thầy Minh tóc nâu, đeo kính, sơ mi cà vạt, cầm bút đỏ chỉ bảng và ôm sách cam.
 * - `co`: cô My tóc dài cài hoa, áo dài đỏ thêu hoa vàng, tay giơ lên và ôm sách xanh.
 *
 * Miệng (`mieng`), mắt (`mat`), lông mày (`long-may`), gật đầu và cử chỉ tay
 * được điều khiển theo trạng thái giọng đọc để thầy/cô "nói" khớp lời giảng.
 */
export function Teacher({
  speaking = false,
  gesture = "rest",
  variant = "thay",
  className,
  title,
  decorative = false,
}: {
  speaking?: boolean;
  gesture?: TeacherGesture;
  variant?: TeacherVariant;
  className?: string;
  title?: string;
  decorative?: boolean;
}) {
  const mouthRef = useRef<SVGGElement>(null);
  const rawId = "t" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const idOf = (name: string) => `${rawId}-${name}`;
  const label = title ?? teacherRole(variant).title;

  // Miệng mở khép theo âm tiết bằng requestAnimationFrame (không re-render React).
  useEffect(() => {
    const el = mouthRef.current;
    if (!el) return;
    if (!speaking) {
      el.setAttribute("transform", idleMouth);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      // Ba dao động chồng nhau tạo nhịp mở – khép không đều như âm tiết thật.
      let open =
        0.46 +
        0.28 * Math.sin(t * 14.6) +
        0.17 * Math.sin(t * 7.3 + 1.25) +
        0.1 * Math.sin(t * 24.1 + 0.4);
      // Thỉnh thoảng trùng xuống như ngắt câu ngắn.
      const gate = 0.5 + 0.5 * Math.sin(t * 2.35 + 0.6);
      if (gate < 0.12) open *= 0.35;
      open = Math.max(0.08, Math.min(0.96, open));
      const sy = 0.62 + open * 1.06;
      const sx = 0.97 + open * 0.07;
      el.setAttribute(
        "transform",
        `translate(${MOUTH_PIVOT.x} ${MOUTH_PIVOT.y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-MOUTH_PIVOT.x} ${-MOUTH_PIVOT.y})`,
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking]);

  const rightArm = RIGHT_ARM_ANGLE[gesture] ?? 0;
  const leftArm = LEFT_ARM_ANGLE[gesture] ?? 0;
  const isCo = variant === "co";
  const headClass = cn("teacher-head", speaking && "anim-bob");
  const eyebrowStyle = {
    transform: speaking ? "translateY(-1.6px)" : "translateY(0)",
    transition: "transform .35s ease",
  } as const;

  const eyes = (
    <g id={idOf("mat")} className="anim-blink">
      <ellipse cx="170" cy="162" rx="8" ry="11" fill="#2B2230" />
      <ellipse cx="230" cy="162" rx="8" ry="11" fill="#2B2230" />
      <circle cx="173" cy="158" r="3" fill="#fff" />
      <circle cx="233" cy="158" r="3" fill="#fff" />
    </g>
  );

  const brows = (
    <g
      id={idOf("long-may")}
      fill="none"
      stroke="#2B2230"
      strokeWidth="4"
      strokeLinecap="round"
      style={eyebrowStyle}
    >
      <path d="M156 141q14-8 27-1M217 140q13-7 27 1" />
    </g>
  );

  const cheeks = (
    <g id={idOf("ma-hong")} fill="#FF9C9C" opacity=".55">
      <ellipse cx="150" cy="185" rx="13" ry="8" />
      <ellipse cx="250" cy="185" rx="13" ry="8" />
    </g>
  );

  const nose = (
    <path
      d="M197 176q3 5 7 0"
      fill="none"
      stroke="#F2BC95"
      strokeWidth="3"
      strokeLinecap="round"
    />
  );

  const mouth = (
    <g id={idOf("mieng")} ref={mouthRef} transform={idleMouth}>
      <path
        d="M180 193q20 24 40 0z"
        fill="#B8434E"
        stroke="#B8434E"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </g>
  );

  return (
    <svg
      viewBox="0 0 400 640"
      className={cn("block h-auto w-full select-none overflow-visible", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <title>{label}</title>

      {/* Bóng đổ mềm dưới chân */}
      <ellipse cx="200" cy="612" rx="105" ry="12" fill="#000" opacity=".12" />

      {isCo ? (
        <>
          {/* Tóc dài phía sau */}
          <g className={headClass}>
            <path
              id={idOf("toc-sau")}
              d="M200 56C130 56 108 108 110 175c2 60-12 110-18 145 40 22 176 22 216 0-6-35-20-85-18-145 2-67-20-119-90-119z"
              fill="#2B2230"
            />
          </g>

          {/* Giày */}
          <g fill="#2B2230">
            <ellipse cx="170" cy="600" rx="27" ry="12" />
            <ellipse cx="230" cy="600" rx="27" ry="12" />
          </g>

          {/* Thân quần âu dài trắng */}
          <path
            d="M163 350h74l30 246h-57l-10-150-10 150h-57z"
            fill="#FFFFFF"
            stroke="#D3D8E2"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Cổ */}
          <rect x="185" y="205" width="30" height="35" rx="10" fill="#F2BC95" />

          {/* Tai & khuôn mặt (nằm dưới tà áo) */}
          <g className={headClass}>
            <circle cx="126" cy="165" r="14" fill="#FFD7B5" />
            <circle cx="274" cy="165" r="14" fill="#FFD7B5" />
            <path
              d="M126 145C126 95 158 72 200 72s74 23 74 73v18c0 40-34 63-74 63s-74-23-74-63z"
              fill="#FFD7B5"
            />
          </g>

          {/* Áo dài đỏ */}
          <path
            d="M181 230q19 9 38 0c24 6 43 14 47 34l-30 86c4 55 14 120 20 172q-56 18-112 0c6-52 16-117 20-172l-30-86c4-20 23-28 47-34z"
            fill="#E8546B"
            stroke="#C43D55"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Cổ áo dài */}
          <path
            d="M183 224q17 9 34 0v14q-17 10-34 0z"
            fill="#E8546B"
            stroke="#C43D55"
            strokeWidth="3"
          />
          <path d="M200 240q22 20 40 30" fill="none" stroke="#C43D55" strokeWidth="3" />
          {/* Hoa vàng thêu trên tà áo */}
          <g fill="#FFD66B">
            <circle cx="178" cy="470" r="7" />
            <circle cx="190" cy="488" r="5" />
            <circle cx="169" cy="493" r="4" />
          </g>

          {/* Tay phải giơ lên (vẫy chào) */}
          <g
            id={idOf("tay-phai")}
            className={cn("teacher-arm", gesture === "wave" && "anim-wave")}
            style={{
              transform: `rotate(${rightArm}deg)`,
              transformOrigin: "252px 265px",
              transformBox: "view-box",
            }}
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M252 265L295 300L312 245" stroke="#C43D55" strokeWidth="35" />
              <path d="M252 265L295 300L312 245" stroke="#E8546B" strokeWidth="30" />
            </g>
            <circle cx="315" cy="229" r="16" fill="#FFD7B5" />
          </g>

          {/* Tay trái ôm sách xanh */}
          <g
            id={idOf("tay-trai")}
            className="teacher-arm"
            style={{
              transform: `rotate(${leftArm}deg)`,
              transformOrigin: "148px 265px",
              transformBox: "view-box",
            }}
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M148 265L126 330L168 352" stroke="#C43D55" strokeWidth="35" />
              <path d="M148 265L126 330L168 352" stroke="#E8546B" strokeWidth="30" />
            </g>
            <g transform="translate(150 295) rotate(-8)">
              <rect width="66" height="84" rx="6" fill="#2E8B8B" />
              <rect x="58" y="6" width="8" height="72" fill="#FFF6E0" />
              <rect x="13" y="16" width="34" height="8" rx="4" fill="#fff" opacity=".85" />
            </g>
            <circle cx="170" cy="356" r="16" fill="#FFD7B5" />
          </g>

          {/* Tóc mái, hoa cài tóc & nét mặt */}
          <g className={headClass}>
            <path
              id={idOf("toc-truoc")}
              d="M122 172C110 98 146 62 200 62s92 36 78 112c-8-28-14-44-22-56-30 20-70 26-112 14-10 10-16 22-22 40z"
              fill="#2B2230"
            />
            <g transform="translate(262 108)" fill="#fff">
              <circle cy="-9" r="8" />
              <circle cx="9" cy="-2" r="8" />
              <circle cx="5" cy="8" r="8" />
              <circle cx="-6" cy="8" r="8" />
              <circle cx="-9" cy="-2" r="8" />
              <circle r="6" fill="#FFC53D" />
            </g>
            {eyes}
            {brows}
            {cheeks}
            {nose}
            {mouth}
          </g>
        </>
      ) : (
        <>
          {/* Giày */}
          <g fill="#2B2230">
            <ellipse cx="163" cy="598" rx="32" ry="14" />
            <ellipse cx="237" cy="598" rx="32" ry="14" />
          </g>
          {/* Quần âu */}
          <path d="M148 390h104l4 202h-42l-14-140-14 140h-42z" fill="#34456B" />
          {/* Cổ */}
          <rect x="185" y="205" width="30" height="35" rx="10" fill="#F2BC95" />

          {/* Tai & khuôn mặt */}
          <g className={headClass}>
            <circle cx="126" cy="165" r="14" fill="#FFD7B5" />
            <circle cx="274" cy="165" r="14" fill="#FFD7B5" />
            <path
              d="M126 145C126 95 158 72 200 72s74 23 74 73v18c0 40-34 63-74 63s-74-23-74-63z"
              fill="#FFD7B5"
            />
          </g>

          {/* Áo sơ mi trắng + cà vạt xanh */}
          <path
            d="M180 230l20 14 20-14c28 4 50 14 52 36l-22 62v72H150v-72l-22-62c2-22 24-32 52-36z"
            fill="#F7FAFF"
            stroke="#BCC7DA"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M191 245h18l-4 17 11 100-16 20-16-20 11-100z"
            fill="#2F6FD6"
          />
          {/* Cổ áo sơ mi */}
          <path
            d="M180 228l20 17-20 16-12-25zM220 228l-20 17 20 16 12-25z"
            fill="#fff"
            stroke="#BCC7DA"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Thắt lưng */}
          <rect x="148" y="390" width="104" height="18" rx="4" fill="#5A3E36" />
          <rect x="189" y="389" width="22" height="20" rx="4" fill="#E8B84A" />

          {/* Tay phải cầm bút đỏ chỉ bảng */}
          <g
            id={idOf("tay-phai")}
            className={cn("teacher-arm", gesture === "wave" && "anim-wave")}
            style={{
              transform: `rotate(${rightArm}deg)`,
              transformOrigin: "255px 268px",
              transformBox: "view-box",
            }}
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M255 268L298 308L315 258" stroke="#BCC7DA" strokeWidth="35" />
              <path d="M255 268L298 308L315 258" stroke="#F7FAFF" strokeWidth="30" />
            </g>
            <path
              d="M312 252L372 130"
              stroke="#A9713F"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="372" cy="130" r="7" fill="#E8546B" />
            <circle cx="317" cy="244" r="16" fill="#FFD7B5" />
          </g>

          {/* Tay trái ôm sách cam */}
          <g
            id={idOf("tay-trai")}
            className="teacher-arm"
            style={{
              transform: `rotate(${leftArm}deg)`,
              transformOrigin: "145px 268px",
              transformBox: "view-box",
            }}
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M145 268L120 338L162 362" stroke="#BCC7DA" strokeWidth="35" />
              <path d="M145 268L120 338L162 362" stroke="#F7FAFF" strokeWidth="30" />
            </g>
            <g transform="translate(142 304) rotate(-8)">
              <rect width="66" height="84" rx="6" fill="#E89B3C" />
              <rect x="58" y="6" width="8" height="72" fill="#FFF6E0" />
              <rect x="13" y="16" width="34" height="8" rx="4" fill="#fff" opacity=".85" />
            </g>
            <circle cx="163" cy="366" r="16" fill="#FFD7B5" />
          </g>

          {/* Tóc, nét mặt & kính */}
          <g className={headClass}>
            <path
              id={idOf("toc")}
              d="M124 165C108 92 150 58 205 60c30-6 62 10 66 34 16 18 14 46 5 72-5-26-8-42-20-54-28 8-70 4-92-14-10 18-24 24-34 30z"
              fill="#2B2230"
            />
            {eyes}
            {brows}
            {cheeks}
            {nose}
            {mouth}
            {/* Kính */}
            <g id={idOf("kinh")} fill="none" stroke="#3D4A63" strokeWidth="4">
              <rect x="148" y="146" width="44" height="34" rx="13" />
              <rect x="208" y="146" width="44" height="34" rx="13" />
              <path d="M192 158q8-5 16 0M148 157l-18-4M252 157l18-4" />
            </g>
          </g>
        </>
      )}
    </svg>
  );
}
