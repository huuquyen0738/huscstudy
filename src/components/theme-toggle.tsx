"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { getResolvedTheme, saveThemeChoice, subscribeTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const getServerTheme = () => "light" as const;

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, getResolvedTheme, getServerTheme);

  const toggle = () => {
    saveThemeChoice(theme === "dark" ? "light" : "dark");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface/80 text-ink-2 backdrop-blur transition hover:border-line-strong hover:bg-surface hover:text-ink",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-[18px]" aria-hidden />
      ) : (
        <Moon className="size-[18px]" aria-hidden />
      )}
    </button>
  );
}
