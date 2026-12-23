import {
  Atom,
  BookOpen,
  Dna,
  FlaskConical,
  Gauge,
  Globe,
  Landmark,
  Languages,
  type LucideIcon,
} from "lucide-react";
import type { FileType } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CoverVariant {
  bg: string;
  ink: string;
  accent: string;
  Icon: LucideIcon;
  label: string;
}

const COVERS: CoverVariant[] = [
  {
    bg: "linear-gradient(135deg, #0b4470 0%, #0e5f9c 55%, #2f9ad8 100%)",
    ink: "#f6fbff",
    accent: "#f6c66d",
    Icon: Dna,
    label: "Khoa học tự nhiên",
  },
  {
    bg: "linear-gradient(135deg, #6f3715 0%, #a86222 55%, #d99b38 100%)",
    ink: "#fffaf0",
    accent: "#ffe0a8",
    Icon: Gauge,
    label: "Vật lý",
  },
  {
    bg: "linear-gradient(135deg, #1c315e 0%, #2a4d86 55%, #3f7fa8 100%)",
    ink: "#f6f9ff",
    accent: "#ffd58a",
    Icon: Atom,
    label: "Khoa học",
  },
  {
    bg: "linear-gradient(135deg, #5c2440 0%, #8b3556 55%, #c5687a 100%)",
    ink: "#fff8f4",
    accent: "#ffd9a8",
    Icon: BookOpen,
    label: "Ngữ văn",
  },
  {
    bg: "linear-gradient(135deg, #0f3d4a 0%, #176274 55%, #3b97a3 100%)",
    ink: "#f4fdff",
    accent: "#ffd58a",
    Icon: Globe,
    label: "Xã hội",
  },
  {
    bg: "linear-gradient(135deg, #34421a 0%, #566a22 55%, #8b9c3a 100%)",
    ink: "#fbfdf0",
    accent: "#ffe6a6",
    Icon: FlaskConical,
    label: "Thí nghiệm",
  },
];

const EXTRA_ICONS: LucideIcon[] = [Landmark, Languages];

export const FILE_TYPE_LABEL: Record<FileType, string> = {
  pdf: "PDF",
  docx: "DOCX",
  pptx: "PPTX",
  txt: "TXT",
};

/** Bìa minh hoạ cho tài liệu (6 biến thể màu + biểu tượng theo chủ đề). */
export function DocCover({
  coverIndex,
  fileType,
  className,
  showLabel = true,
  compact = false,
}: {
  coverIndex: number;
  fileType: FileType;
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}) {
  const v = COVERS[Math.abs(coverIndex) % COVERS.length];
  const Icon = v.Icon ?? EXTRA_ICONS[coverIndex % EXTRA_ICONS.length];
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: v.bg, color: v.ink }}
      aria-hidden
    >
      {/* Vòng tròn trang trí */}
      <svg
        className={cn("pointer-events-none absolute", compact ? "-right-6 -top-6 size-24 opacity-20" : "-right-10 -top-12 size-48 opacity-[0.14]")}
        viewBox="0 0 200 200"
        fill="none"
      >
        <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="2" strokeDasharray="3 8" />
        <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="36" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <svg
        className={cn("pointer-events-none absolute opacity-[0.07]", compact ? "-bottom-8 -left-8 size-24" : "-bottom-10 -left-8 size-40")}
        viewBox="0 0 200 200"
        fill="currentColor"
      >
        <circle cx="20" cy="20" r="3" />
        <circle cx="50" cy="20" r="3" />
        <circle cx="80" cy="20" r="3" />
        <circle cx="20" cy="50" r="3" />
        <circle cx="50" cy="50" r="3" />
        <circle cx="80" cy="50" r="3" />
        <circle cx="20" cy="80" r="3" />
        <circle cx="50" cy="80" r="3" />
        <circle cx="80" cy="80" r="3" />
      </svg>
      <Icon
        className={cn(
          "absolute opacity-20",
          compact ? "bottom-2 right-2 size-9" : "bottom-3 right-4 size-28",
        )}
        strokeWidth={1.4}
      />
      {!compact ? (
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span
            className="rounded-md px-2 py-1 text-[11px] font-extrabold tracking-wider"
            style={{ background: v.accent, color: "#2b1a04" }}
          >
            {FILE_TYPE_LABEL[fileType]}
          </span>
          {showLabel ? (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
              style={{ background: "rgba(255,255,255,.14)" }}
            >
              {v.label}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function coverLabel(coverIndex: number): string {
  return COVERS[Math.abs(coverIndex) % COVERS.length].label;
}
