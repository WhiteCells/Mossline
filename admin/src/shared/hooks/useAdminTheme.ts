import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type ThemeMode = "light" | "dark";

function initialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem("mossline-admin-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* 存储不可用时跟随系统主题。 */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#1c1c1c" : "#f3eee4");
  document
    .querySelector<HTMLLinkElement>('link[rel="icon"]')
    ?.setAttribute("href", theme === "dark" ? "/favicon-dark.svg" : "/favicon.svg");
}

let currentTheme: ThemeMode | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getTheme(): ThemeMode {
  if (currentTheme === null) {
    currentTheme = initialTheme();
    applyTheme(currentTheme);
  }
  return currentTheme;
}

function setTheme(next: ThemeMode) {
  currentTheme = next;
  applyTheme(next);
  try {
    localStorage.setItem("mossline-admin-theme", next);
  } catch {
    /* 当前会话仍可切换主题。 */
  }
  listeners.forEach((listener) => listener());
}

// 在会话恢复前应用主题，避免深色模式下的加载画面使用浅色背景。
export function initializeAdminTheme() {
  applyTheme(getTheme());
}

let themeTransition: ViewTransition | undefined;

function toggleTheme() {
  const update = () => setTheme(getTheme() === "dark" ? "light" : "dark");
  if (themeTransition) {
    themeTransition.skipTransition();
    void themeTransition.updateCallbackDone.then(update, update);
    return;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
  } else if (document.startViewTransition && !document.hidden) {
    themeTransition = document.startViewTransition(() => flushSync(update));
    void themeTransition.ready.catch(() => {});
    const clear = () => {
      themeTransition = undefined;
    };
    void themeTransition.finished.then(clear, clear);
  } else {
    update();
  }
}

export function useAdminTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    getTheme,
    (): ThemeMode => "light",
  );
  return { theme, toggleTheme };
}
