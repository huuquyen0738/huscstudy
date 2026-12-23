"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

export type TeacherGesture = "rest" | "point" | "wave" | "open" | "think";
export type TeacherVariant = "thay" | "co";

/**
 * Góc xoay của cánh tay chỉ bảng quanh khớp vai.
 * Các góc được giữ trong khoảng an toàn để bàn tay luôn nằm trong khung hình
 * và cánh tay không vung qua đầu hay tách khỏi vai.
 */
const GESTURE_ANGLE: Record<TeacherGesture, number> = {
  rest: 3,
  open: 24,
  point: 50,
  think: 92,
  wave: 104,
};

const IDLE_MOUTH = "translate(180 234) scale(1 0.24)";

export function teacherRole(variant: TeacherVariant): {
  role: "Thầy" | "Cô";
  roleLower: "thầy" | "cô";
  title: string;
} {
  return variant === "co"
    ? { role: "Cô", roleLower: "cô", title: "Cô Husc" }
    : { role: "Thầy", roleLower: "thầy", title: "Thầy Husc" };
}

interface TeacherPalette {
  blazer: [string, string, string];
  blazerShade: string;
  seam: string;
  sleeve: [string, string];
  sleeveHighlight: string;
  lapelLeft: string;
  lapelRight: string;
  lapelShade: string;
  book: [string, string];
  bookSpine: string;
  pocket: string;
  tagAccent: string;
  hair: [string, string];
  hairHighlight: string;
  lip: string;
  browWidth: number;
}

const PALETTES: Record<TeacherVariant, TeacherPalette> = {
  thay: {
    blazer: ["#2b6fb0", "#1b558f", "#0e3c6b"],
    blazerShade: "#0b3057",
    seam: "#4d90cf",
    sleeve: ["#3178bd", "#184f86"],
    sleeveHighlight: "#74b2e8",
    lapelLeft: "#2f79bd",
    lapelRight: "#21629f",
    lapelShade: "#0e3a66",
    book: ["#f2b552", "#d98f24"],
    bookSpine: "#bd7c1c",
    pocket: "#f6c66d",
    tagAccent: "#e2a23b",
    hair: ["#3b2d26", "#241b17"],
    hairHighlight: "#4a382f",
    lip: "#5d2a25",
    browWidth: 5.4,
  },
  co: {
    blazer: ["#d06b8a", "#b34e70", "#8c3755"],
    blazerShade: "#6d2943",
    seam: "#e59ab1",
    sleeve: ["#d67694", "#a84565"],
    sleeveHighlight: "#ffc2d5",
    lapelLeft: "#db7d9a",
    lapelRight: "#c05f7f",
    lapelShade: "#7a2d49",
    book: ["#63bdf2", "#2c8fd6"],
    bookSpine: "#1f73b3",
    pocket: "#fbe08f",
    tagAccent: "#2c8fd6",
    hair: ["#3a2b36", "#1f1620"],
    hairHighlight: "#5a4254",
    lip: "#9a3f52",
    browWidth: 4.4,
  },
};

/**
 * Giáo viên Husc — nhân vật minh hoạ vẽ hoàn toàn bằng SVG, có hai phiên bản:
 * thầy Husc (áo vest xanh) và cô Husc (áo vest hồng, tóc búi cao).
 * Miệng, lông mày, cử chỉ tay và nhịp gật đầu được điều khiển trực tiếp
 * theo trạng thái giọng đọc để giáo viên "nói" khớp với lời giảng.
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
  const uid = `t${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const p = PALETTES[variant];
  const isCo = variant === "co";
  const label = title ?? teacherRole(variant).title;

  // Miệng mở khép theo âm tiết bằng requestAnimationFrame (không re-render React).
  useEffect(() => {
    const el = mouthRef.current;
    if (!el) return;
    if (!speaking) {
      el.setAttribute("transform", IDLE_MOUTH);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      // Ba dao động chồng nhau tạo nhịp mở – khép không đều như âm tiết thật.
      let open =
        0.44 +
        0.27 * Math.sin(t * 14.6) +
        0.18 * Math.sin(t * 7.3 + 1.25) +
        0.11 * Math.sin(t * 24.1 + 0.4);
      // Thỉnh thoảng trùng xuống như ngắt câu ngắn.
      const gate = 0.5 + 0.5 * Math.sin(t * 2.35 + 0.6);
      if (gate < 0.12) open *= 0.35;
      open = Math.max(0.08, Math.min(0.96, open));
      el.setAttribute(
        "transform",
        `translate(180 ${234 + open * 1.6}) scale(${(1 + open * 0.05).toFixed(3)} ${(0.18 + open * 0.96).toFixed(3)})`,
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking]);

  // Cử chỉ tay xoay quanh khớp vai (130, 338); ghi trực tiếp để CSS transition mượt.
  const armAngle = GESTURE_ANGLE[gesture];
  const headAnim = speaking ? "anim-bob" : undefined;
  const skin = `url(#${uid}-skin)`;
  const sleeve = `url(#${uid}-sleeve)`;

  return (
    <svg
      viewBox="0 0 360 480"
      className={cn("block h-auto w-full select-none overflow-visible", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#f8cda8" />
          <stop offset="1" stopColor="#efb78c" />
        </linearGradient>
        <linearGradient id={`${uid}-blazer`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.blazer[0]} />
          <stop offset="0.55" stopColor={p.blazer[1]} />
          <stop offset="1" stopColor={p.blazer[2]} />
        </linearGradient>
        <linearGradient id={`${uid}-sleeve`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.sleeve[0]} />
          <stop offset="1" stopColor={p.sleeve[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-hair`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={p.hair[0]} />
          <stop offset="1" stopColor={p.hair[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-book`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.book[0]} />
          <stop offset="1" stopColor={p.book[1]} />
        </linearGradient>
        <radialGradient id={`${uid}-cheek`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e98d6d" stopOpacity={isCo ? "0.5" : "0.42"} />
          <stop offset="1" stopColor="#e98d6d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-shirt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#f1e6d2" />
        </linearGradient>
        <clipPath id={`${uid}-left-lens`}>
          <rect x="137" y="176" width="42" height="34" rx="14" />
        </clipPath>
        <clipPath id={`${uid}-right-lens`}>
          <rect x="181" y="176" width="42" height="34" rx="14" />
        </clipPath>
      </defs>

      {/* Bóng đổ nhẹ dưới chân */}
      <ellipse cx="180" cy="474" rx="128" ry="14" fill="#000" opacity="0.16" />

      {/* ───────── Thân & áo vest ───────── */}
      <g>
        {/* Vai và thân áo */}
        <path
          d="M 62 480 C 62 404 76 344 122 312 L 160 294 L 200 294 L 238 312 C 284 344 298 404 298 480 Z"
          fill={`url(#${uid}-blazer)`}
        />
        {/* Bóng bên phải thân áo */}
        <path
          d="M 262 336 C 282 372 288 424 288 480 L 298 480 C 298 404 284 344 238 312 Z"
          fill={p.blazerShade}
          opacity="0.45"
        />
        {/* Nếp gấp vải hai bên */}
        <path d="M 92 398 C 88 424 88 452 90 480" stroke={p.blazerShade} strokeWidth="3" fill="none" opacity="0.5" />
        <path d="M 268 402 C 272 426 272 452 270 480" stroke={p.blazerShade} strokeWidth="3" fill="none" opacity="0.45" />

        {/* Áo sơ mi bên trong */}
        <path d="M 158 292 L 202 292 L 214 324 L 180 414 L 146 324 Z" fill={`url(#${uid}-shirt)`} />
        {/* Nếp gấp áo sơ mi */}
        <path d="M 180 330 L 180 404" stroke="#d9c8a9" strokeWidth="1.6" opacity="0.7" />
        <circle cx="186" cy="350" r="2.1" fill="#cbb794" />
        <circle cx="186" cy="374" r="2.1" fill="#cbb794" />
        {/* Cổ áo */}
        <path d="M 158 291 L 181 318 L 164 330 L 146 303 Z" fill="#fffdf7" />
        <path d="M 202 291 L 179 318 L 196 330 L 214 303 Z" fill="#f4ead8" />
        <path d="M 158 291 L 181 318 L 179 322 L 154 297 Z" fill="#e8dcc6" opacity="0.6" />

        {/* Ve áo vest trái */}
        <path d="M 150 300 L 180 416 L 124 378 L 132 340 L 142 332 L 136 322 Z" fill={p.lapelLeft} />
        <path d="M 150 300 L 180 416 L 172 412 L 142 320 Z" fill={p.lapelShade} opacity="0.55" />
        {/* Ve áo vest phải */}
        <path d="M 210 300 L 180 416 L 236 378 L 228 340 L 218 332 L 224 322 Z" fill={p.lapelRight} />
        <path d="M 210 300 L 180 416 L 188 412 L 218 320 Z" fill={p.lapelShade} opacity="0.45" />
        {/* Đường chỉ may ve áo */}
        <path d="M 142 332 L 130 342 L 126 374" stroke={p.seam} strokeWidth="1.5" fill="none" opacity="0.6" />
        <path d="M 218 332 L 230 342 L 234 374" stroke={p.seam} strokeWidth="1.5" fill="none" opacity="0.5" />

        {/* Khuy áo vest */}
        <circle cx="171" cy="436" r="4.2" fill={p.lapelShade} />
        <circle cx="171" cy="436" r="1.7" fill={p.seam} />
        <circle cx="171" cy="458" r="4.2" fill={p.lapelShade} />
        <circle cx="171" cy="458" r="1.7" fill={p.seam} />

        {/* Khăn mùi soa ở túi ngực */}
        <path d="M 230 392 L 262 392 L 257 378 L 248 387 L 240 377 Z" fill={p.pocket} />
        <path d="M 248 387 L 248 392" stroke="#c98d2a" strokeWidth="1.4" opacity="0.7" />
        <path d="M 226 392 L 266 392" stroke={p.blazerShade} strokeWidth="2.6" strokeLinecap="round" />

        {/* Thẻ tên nhỏ trên ngực */}
        <g transform="rotate(-7 106 392)">
          <rect x="88" y="380" width="38" height="24" rx="4" fill="#f8f1e2" />
          <rect x="88" y="380" width="10" height="24" rx="4" fill={p.tagAccent} />
          <rect x="102" y="386" width="19" height="2.6" rx="1.3" fill={p.blazer[1]} />
          <rect x="102" y="392" width="13" height="2.4" rx="1.2" fill="#9fb3aa" />
        </g>

        {/* Dây chuyền nhỏ cho phiên bản cô giáo */}
        {isCo ? (
          <g>
            <path
              d="M 158 296 C 166 314 194 314 202 296"
              stroke="#f8d477"
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="180" cy="311" r="4.2" fill="#f8d477" />
            <circle cx="179" cy="309.6" r="1.4" fill="#fff6d6" />
          </g>
        ) : null}
      </g>

      {/* ───────── Cánh tay phải (ôm sách, cố định, khớp vai có nắp vai tròn) ───────── */}
      <g>
        {/* Ống tay áo phải: nối liền từ nắp vai (238, 330) xuống cổ tay (262, 432) */}
        <circle cx="238" cy="330" r="20" fill={sleeve} />
        <path
          d="M 222 336 C 238 356 252 396 250 434 L 282 438 C 284 394 272 350 254 326 Z"
          fill={sleeve}
        />
        <path
          d="M 252 334 C 268 358 276 396 276 428"
          stroke={p.sleeveHighlight}
          strokeWidth="2.2"
          fill="none"
          opacity="0.4"
          strokeLinecap="round"
        />
        {/* Cổ tay áo sơ mi */}
        <path d="M 249 430 L 284 434 L 283 447 L 248 443 Z" fill="#fbf4e6" />
        {/* Quyển sách trên tay */}
        <g transform="rotate(-7 252 414)">
          <rect x="222" y="372" width="66" height="86" rx="7" fill={`url(#${uid}-book)`} />
          <rect x="222" y="372" width="12" height="86" rx="6" fill={p.bookSpine} />
          <rect x="240" y="386" width="38" height="26" rx="4" fill="#fff6e2" />
          <path d="M 246 394 H 271 M 246 400 H 265 M 246 406 H 258" stroke="#b98a3a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="271" cy="438" r="5" fill="#fff6e2" opacity="0.85" />
        </g>
        {/* Bàn tay giữ sách */}
        <path
          d="M 252 438 C 242 444 240 458 248 468 C 258 476 276 470 280 456 C 282 446 274 436 264 436 Z"
          fill={skin}
        />
        <path
          d="M 256 446 C 262 448 268 448 274 446 M 254 455 C 261 458 268 458 275 456"
          stroke="#d6956a"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
      </g>

      {/* ───────── Cánh tay trái (cầm phấn chỉ bảng) ─────────
          Cả cánh tay là một khối cứng xoay quanh khớp vai (130, 338).
          Nắp vai hình tròn cùng màu ống tay nằm đúng tâm xoay nên dù xoay
          góc nào, tay áo vẫn khớp kín với vai và không bao giờ hở khớp. */}
      <g
        className="teacher-arm"
        style={{
          transform: `rotate(${armAngle}deg)`,
          transformOrigin: "130px 338px",
          transformBox: "view-box",
        }}
      >
        {/* Nắp vai tròn — tâm đúng bằng tâm xoay */}
        <circle cx="130" cy="338" r="21" fill={sleeve} />
        <path
          d="M 112 344 C 120 353 140 354 149 345"
          stroke={p.blazerShade}
          strokeWidth="2"
          fill="none"
          opacity="0.4"
          strokeLinecap="round"
        />
        {/* Ống tay áo */}
        <path
          d="M 112 336 C 99 364 93 400 95 430 L 127 435 C 131 402 141 364 151 340 Z"
          fill={sleeve}
        />
        <path
          d="M 114 340 C 105 366 100 398 99 422"
          stroke={p.sleeveHighlight}
          strokeWidth="2.2"
          fill="none"
          opacity="0.45"
          strokeLinecap="round"
        />
        {/* Cổ tay áo sơ mi */}
        <path d="M 93 427 L 129 433 L 127 447 L 91 440 Z" fill="#fbf4e6" />
        <path d="M 93 436 L 128 442" stroke="#d9c8a9" strokeWidth="1.6" opacity="0.7" />

        {/* Bàn tay + viên phấn */}
        <g
          className={gesture === "wave" ? "anim-wave" : undefined}
          style={
            gesture === "wave"
              ? { transformOrigin: "110px 438px", transformBox: "view-box" }
              : undefined
          }
        >
          <path
            d="M 92 440 C 83 448 82 464 90 473 C 100 480 116 475 121 463 L 126 446 Z"
            fill={skin}
          />
          <path
            d="M 97 456 C 103 459 110 459 116 456 M 96 465 C 102 468 108 468 113 466"
            stroke="#d6956a"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
          {/* Viên phấn */}
          <g transform="rotate(24 80 462)">
            <rect x="65" y="458" width="31" height="8.5" rx="4.2" fill="#fffaf0" />
            <rect x="65" y="458" width="9" height="8.5" rx="4.2" fill="#e6dcc8" />
          </g>
        </g>
      </g>

      {/* ───────── Cổ, đầu & khuôn mặt ───────── */}
      <g
        className={headAnim}
        style={headAnim ? { transformOrigin: "180px 300px", transformBox: "view-box" } : undefined}
      >
        {/* Tóc dài phía sau cho phiên bản cô giáo */}
        {isCo ? (
          <g>
            <path
              d="M 124 186 C 102 212 96 262 92 306 C 108 314 132 302 140 268 C 132 242 128 214 132 194 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 236 186 C 258 212 264 262 268 306 C 252 314 228 302 220 268 C 228 242 232 214 228 194 Z"
              fill={`url(#${uid}-hair)`}
            />
            {/* Búi tóc cao */}
            <circle cx="196" cy="104" r="25" fill={`url(#${uid}-hair)`} />
            <path d="M 180 92 C 190 84 206 86 214 98" stroke={p.hairHighlight} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.6" />
            <path d="M 174 114 C 184 122 198 124 212 118" stroke={p.hairHighlight} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.4" />
            {/* Dây buộc tóc màu xanh trời */}
            <path d="M 174 122 C 184 128 198 129 208 124" stroke="#58b7ef" strokeWidth="5" strokeLinecap="round" fill="none" />
          </g>
        ) : null}

        {/* Cổ */}
        <path d="M 158 246 L 202 246 L 204 300 C 196 310 164 310 156 300 Z" fill="#e4ad82" />
        <path d="M 158 248 C 170 262 190 262 202 248 L 202 262 C 188 272 172 272 158 262 Z" fill="#cf976d" opacity="0.55" />

        {/* Tai */}
        <ellipse cx="122" cy="196" rx="13" ry="17" fill="#f1bb91" />
        <ellipse cx="238" cy="196" rx="13" ry="17" fill="#e9b085" />
        <path d="M 121 188 C 116 192 116 200 121 204" stroke="#d09269" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M 239 188 C 244 192 244 200 239 204" stroke="#c78a62" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Khuyên tai nhỏ cho cô giáo */}
        {isCo ? (
          <>
            <circle cx="121" cy="211" r="3.4" fill="#58b7ef" />
            <circle cx="120.2" cy="210.2" r="1.1" fill="#e9f6ff" />
            <circle cx="239" cy="211" r="3.4" fill="#58b7ef" />
            <circle cx="238.2" cy="210.2" r="1.1" fill="#e9f6ff" />
          </>
        ) : null}

        {/* Mặt */}
        <path
          d="M 180 122 C 214 122 236 150 237 188 C 238 220 224 246 203 260 C 193 266 167 266 157 260 C 136 246 122 220 123 188 C 124 150 146 122 180 122 Z"
          fill={skin}
        />
        {/* Bóng nhẹ bên phải khuôn mặt */}
        <path
          d="M 237 188 C 238 220 224 246 203 260 C 199 262 194 264 188 265 C 208 252 224 228 228 194 C 229 184 230 174 229 166 Z"
          fill="#e2a47a"
          opacity="0.5"
        />
        {/* Má ửng hồng */}
        <ellipse cx="147" cy="220" rx="14" ry="9" fill={`url(#${uid}-cheek)`} />
        <ellipse cx="213" cy="220" rx="14" ry="9" fill={`url(#${uid}-cheek)`} />

        {/* Lông mày */}
        <g
          style={{
            transform: speaking ? "translateY(-1.6px)" : "translateY(0)",
            transition: "transform .35s ease",
          }}
        >
          <path d="M 142 173 C 150 167 164 166 174 171" stroke="#2a211c" strokeWidth={p.browWidth} strokeLinecap="round" fill="none" />
          <path d="M 186 171 C 196 166 210 167 218 173" stroke="#2a211c" strokeWidth={p.browWidth} strokeLinecap="round" fill="none" />
        </g>

        {/* Mắt sau tròng kính */}
        <g className="anim-blink">
          <ellipse cx="158" cy="193" rx="8.4" ry="9.2" fill="#fffdf8" />
          <circle cx="159.6" cy="194" r="4.7" fill="#3a2a20" />
          <circle cx="158" cy="192" r="1.5" fill="#fff" />
          <ellipse cx="202" cy="193" rx="8.4" ry="9.2" fill="#fffdf8" />
          <circle cx="203.6" cy="194" r="4.7" fill="#3a2a20" />
          <circle cx="202" cy="192" r="1.5" fill="#fff" />
        </g>
        {/* Mí trên (cô giáo có thêm hàng mi cong) */}
        <path d="M 149 189 C 153 184 164 184 168 189" stroke="#3a2a20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M 193 189 C 197 184 208 184 212 189" stroke="#3a2a20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {isCo ? (
          <>
            <path d="M 149.5 188.6 L 145.5 185.4 M 167 187 L 169.6 183.8" stroke="#3a2a20" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M 211.5 188.6 L 215.5 185.4 M 194 187 L 191.4 183.8" stroke="#3a2a20" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        ) : null}

        {/* Gọng kính */}
        <g>
          <path d="M 137 190 L 124 187" stroke="#22312d" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M 223 190 L 236 187" stroke="#22312d" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="137" y="176" width="42" height="34" rx="14" fill="#ffffff" fillOpacity="0.12" stroke="#22312d" strokeWidth="4.4" />
          <rect x="181" y="176" width="42" height="34" rx="14" fill="#ffffff" fillOpacity="0.12" stroke="#22312d" strokeWidth="4.4" />
          <path d="M 179 188 C 180 185 181 185 182 188" stroke="#22312d" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* Vệt phản sáng trên tròng kính */}
          <g clipPath={`url(#${uid}-left-lens)`} opacity="0.32">
            <path d="M 145 212 L 156 176" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
            <path d="M 153 212 L 163 180" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g clipPath={`url(#${uid}-right-lens)`} opacity="0.28">
            <path d="M 190 212 L 200 178" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>

        {/* Mũi */}
        <path
          d="M 181 196 C 179 205 176 211 172 216 C 176 220.5 185 220.5 189 216"
          stroke="#d19168"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* Nếp cười hai bên miệng */}
        <path d="M 163 224 C 159 230 159 236 163 241" stroke="#c67f62" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.75" />
        <path d="M 197 224 C 201 230 201 236 197 241" stroke="#c67f62" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.75" />

        {/* Miệng động — được cập nhật trực tiếp bởi requestAnimationFrame */}
        <g ref={mouthRef} transform={IDLE_MOUTH}>
          <ellipse cx="0" cy="0" rx="15.5" ry="9" fill={p.lip} />
          <path d="M -12 -8.8 H 12 V -5.4 Q 0 -3 -12 -5.4 Z" fill="#fff8ef" />
          <ellipse cx="0" cy="5" rx="7.6" ry="4" fill="#d47a70" />
        </g>

        {/* Rãnh cằm nhỏ */}
        <path d="M 172 250 Q 180 253.5 188 250" stroke="#dc9c72" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.8" />

        {/* Tóc mái & đỉnh đầu */}
        <path
          d="M 121 196 C 110 146 138 104 184 102 C 228 100 252 136 239 196 C 236 174 230 160 221 150 C 204 160 178 162 150 146 C 140 154 130 172 121 196 Z"
          fill={`url(#${uid}-hair)`}
        />
        {/* Mái tóc vuốt chéo */}
        <path
          d={
            isCo
              ? "M 150 146 C 167 134 198 134 223 152 C 212 164 186 168 160 158 Z"
              : "M 150 146 C 167 135 196 134 221 150 C 208 161 180 165 158 156 Z"
          }
          fill={p.hair[0]}
        />
        <path d="M 160 117 C 180 109 204 111 222 123" stroke={p.hairHighlight} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.6" />
        <path d="M 128 176 C 126 156 136 136 152 124" stroke={p.hairHighlight} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.4" />
        {/* Một lọn tóc mai mềm cho cô giáo */}
        {isCo ? (
          <path
            d="M 236 190 C 248 206 248 232 240 252 C 244 230 240 210 230 196 Z"
            fill={`url(#${uid}-hair)`}
            opacity="0.9"
          />
        ) : null}
      </g>
    </svg>
  );
}
