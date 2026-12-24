"use client";

import { useEffect, useState } from "react";
import { Library, ListOrdered, PlayCircle, Sparkles } from "lucide-react";
import { LiquidDock, type LiquidDockItem } from "@/components/liquid-dock";

const SECTIONS = [
  {
    id: "cach-hoat-dong",
    href: "#cach-hoat-dong",
    label: "Cách học",
    ariaLabel: "Cách hoạt động",
    icon: ListOrdered,
  },
  {
    id: "xem-thu",
    href: "#xem-thu",
    label: "Giảng thử",
    ariaLabel: "Xem thầy giảng thử",
    icon: PlayCircle,
  },
  {
    id: "tinh-nang",
    href: "#tinh-nang",
    label: "Tính năng",
    ariaLabel: "Tính năng",
    icon: Sparkles,
  },
  {
    id: "thu-vien-mau",
    href: "#thu-vien-mau",
    label: "Thư viện",
    ariaLabel: "Thư viện mẫu",
    icon: Library,
  },
] as const;

const ITEMS: LiquidDockItem[] = SECTIONS.map((section) => ({
  id: section.id,
  href: section.href,
  label: section.label,
  ariaLabel: section.ariaLabel,
  icon: section.icon,
}));

export function LandingDock({ variant }: { variant: "bar" | "dock" }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
      if (atBottom) {
        setActive(SECTIONS.length - 1);
        return;
      }
      const marker = window.scrollY + window.innerHeight * 0.36;
      let next = 0;
      SECTIONS.forEach((section, index) => {
        const el = document.getElementById(section.id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= marker) next = index;
      });
      setActive(next);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <LiquidDock
      items={ITEMS}
      activeIndex={active}
      variant={variant}
      ariaLabel="Điều hướng trang giới thiệu"
      onSelect={(index) => setActive(index)}
    />
  );
}
