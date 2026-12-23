export type ThemeChoice = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "husc-theme";
const THEME_EVENT = "husc:theme-change";

/** Script chạy sớm trong <head> để tránh nháy giao diện khi tải trang. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}")||"light";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.dataset.theme=d?"dark":"light";e.style.colorScheme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();`;

export function readThemeChoice(): ThemeChoice {
  if (typeof window === "undefined") return "light";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === "dark" || raw === "system" ? raw : "light";
  } catch {
    return "light";
  }
}

export function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice === "system") {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }
  return choice;
}

/** Giao diện thực tế đang hiển thị (đã tính cả lựa chọn "theo máy"). */
export function getResolvedTheme(): "light" | "dark" {
  return resolveTheme(readThemeChoice());
}

export function applyTheme(choice: ThemeChoice): void {
  const resolved = resolveTheme(choice);
  const el = document.documentElement;
  el.dataset.theme = resolved;
  el.style.colorScheme = resolved;
}

export function saveThemeChoice(choice: ThemeChoice): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    /* bỏ qua */
  }
  applyTheme(choice);
  try {
    window.dispatchEvent(new Event(THEME_EVENT));
  } catch {
    /* bỏ qua */
  }
}

/** Lắng nghe thay đổi giao diện: lựa chọn trong ứng dụng, tab khác, hoặc cài đặt hệ điều hành. */
export function subscribeTheme(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onLocal = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) {
      applyTheme(readThemeChoice());
      listener();
    }
  };
  const onSystem = () => {
    if (readThemeChoice() === "system") {
      applyTheme("system");
      listener();
    }
  };
  window.addEventListener(THEME_EVENT, onLocal);
  window.addEventListener("storage", onStorage);
  mq.addEventListener("change", onSystem);
  return () => {
    window.removeEventListener(THEME_EVENT, onLocal);
    window.removeEventListener("storage", onStorage);
    mq.removeEventListener("change", onSystem);
  };
}
