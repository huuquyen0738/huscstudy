"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LiquidDockItem {
  id: string;
  href: string;
  label: string;
  ariaLabel?: string;
  icon: LucideIcon;
  badge?: string | number | null;
}

export type LiquidDockVariant = "bar" | "dock";

interface LiquidDockProps {
  items: LiquidDockItem[];
  activeIndex: number;
  variant?: LiquidDockVariant;
  ariaLabel?: string;
  className?: string;
  onSelect?: (index: number, item: LiquidDockItem) => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function scrollToHash(href: string) {
  const el = document.getElementById(href.slice(1));
  if (!el) return;
  el.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
  window.history.replaceState(null, "", href);
}

/**
 * Thanh điều hướng kính lỏng: thấu kính trượt có lò xo giữa các điểm đến,
 * kéo được bằng chuột/cảm ứng và di chuyển bằng phím mũi tên / Home / End.
 */
export function LiquidDock({
  items,
  activeIndex,
  variant = "dock",
  ariaLabel = "Điều hướng",
  className,
  onSelect,
}: LiquidDockProps) {
  const router = useRouter();
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const pointerRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const dragSlotRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const [dragSlot, setDragSlot] = useState<number | null>(null);

  const count = items.length;
  const safeActive = count > 0 ? Math.min(Math.max(activeIndex, 0), count - 1) : 0;
  const displaySlot = dragSlot ?? safeActive;

  const setDrag = useCallback((slot: number | null) => {
    dragSlotRef.current = slot;
    setDragSlot(slot);
  }, []);

  const slotFromX = useCallback(
    (clientX: number) => {
      const nav = navRef.current;
      if (!nav || count === 0) return 0;
      const rect = nav.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      const ratio = (clientX - rect.left) / rect.width;
      return Math.max(0, Math.min(count - 1, Math.floor(ratio * count)));
    },
    [count],
  );

  const activate = useCallback(
    (index: number) => {
      const item = items[index];
      if (!item) return;
      onSelect?.(index, item);
      if (item.href.startsWith("#")) {
        scrollToHash(item.href);
      } else {
        router.push(item.href);
      }
    },
    [items, onSelect, router],
  );

  useEffect(
    () => () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    },
    [],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const state = pointerRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    if (!state.moved) {
      const dx = Math.abs(e.clientX - state.startX);
      const dy = Math.abs(e.clientY - state.startY);
      if (dx < 6 || dx < dy) return;
      state.moved = true;
      if (navRef.current && !navRef.current.hasPointerCapture(e.pointerId)) {
        navRef.current.setPointerCapture(e.pointerId);
      }
      setDrag(slotFromX(e.clientX));
      return;
    }
    setDrag(slotFromX(e.clientX));
  };

  const endPointer = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const state = pointerRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    pointerRef.current = null;
    const wasMoved = state.moved;
    const slot = dragSlotRef.current;
    if (!wasMoved) return;

    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 260);

    if (navRef.current?.hasPointerCapture(e.pointerId)) {
      navRef.current.releasePointerCapture(e.pointerId);
    }
    setDrag(null);
    if (!cancelled && slot !== null) activate(slot);
  };

  const handleClickCapture = (e: ReactMouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  const handleItemClick = (
    e: ReactMouseEvent<HTMLAnchorElement>,
    index: number,
    item: LiquidDockItem,
  ) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      return;
    }
    onSelect?.(index, item);
    if (item.href.startsWith("#")) {
      e.preventDefault();
      scrollToHash(item.href);
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (
      e.key !== "ArrowLeft" &&
      e.key !== "ArrowRight" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    if (count === 0) return;
    e.preventDefault();
    const focusedIndex = itemRefs.current.findIndex(
      (el) => el === document.activeElement,
    );
    const base = focusedIndex >= 0 ? focusedIndex : safeActive;
    let next = base;
    if (e.key === "ArrowRight") next = (base + 1) % count;
    else if (e.key === "ArrowLeft") next = (base - 1 + count) % count;
    else if (e.key === "Home") next = 0;
    else next = count - 1;

    itemRefs.current[next]?.focus({ preventScroll: true });
    activate(next);
  };

  const navStyle = useMemo(() => {
    const step = count > 0 ? 100 / count : 100;
    const overhang = 1.75;
    return {
      "--dock-slot": String(displaySlot),
      "--dock-count": String(count),
      "--dock-mid": String((count - 1) / 2),
      "--dock-lens-left": `${displaySlot * step - overhang}%`,
      "--dock-lens-width": `${step + overhang * 2}%`,
    } as CSSProperties;
  }, [count, displaySlot]);

  if (count === 0) return null;

  return (
    <div className={cn("liquid-dock", `liquid-dock--${variant}`, className)}>
      <nav
        ref={navRef}
        className="liquid-dock-nav"
        aria-label={ariaLabel}
        data-drag={dragSlot !== null ? "true" : "false"}
        style={navStyle}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onLostPointerCapture={(e) => endPointer(e, true)}
        onKeyDown={handleKeyDown}
        onClickCapture={handleClickCapture}
      >
        <i className="liquid-dock-lens" aria-hidden="true" />
        {items.map((item, index) => {
          const active = index === safeActive;
          const lit = index === displaySlot;
          const Icon = item.icon;
          const isHash = item.href.startsWith("#");
          const hasBadge =
            item.badge !== null && item.badge !== undefined && item.badge !== "";
          const content = (
            <>
              <span className="liquid-dock-icon-wrap">
                <Icon className="liquid-dock-icon" aria-hidden="true" strokeWidth={2.1} />
                {hasBadge ? (
                  <span className="liquid-dock-badge" aria-hidden="true">
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span className="liquid-dock-label">{item.label}</span>
            </>
          );
          const shared = {
            ref: (el: HTMLAnchorElement | null) => {
              itemRefs.current[index] = el;
            },
            className: "liquid-dock-item",
            "data-lit": lit ? "true" : "false",
            "aria-label": item.ariaLabel ?? item.label,
            "aria-current": active
              ? isHash
                ? ("location" as const)
                : ("page" as const)
              : undefined,
            draggable: false,
            onClick: (e: ReactMouseEvent<HTMLAnchorElement>) =>
              handleItemClick(e, index, item),
          };
          return isHash ? (
            <a key={item.id} href={item.href} {...shared}>
              {content}
            </a>
          ) : (
            <Link key={item.id} href={item.href} {...shared}>
              {content}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
