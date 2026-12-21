import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { adminTheme } from "../../../../frontend/brand";
import { createThemeStore } from "../../../../frontend/themeMode";
export type { ThemeMode } from "../../../../frontend/themeMode";

const store = createThemeStore(adminTheme, flushSync);

export function useAdminTheme() {
  const theme = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { theme, toggleTheme: store.toggleTheme };
}
