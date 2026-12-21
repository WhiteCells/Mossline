import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { webTheme } from '../../../../frontend/brand'
import { createThemeStore } from '../../../../frontend/themeMode'
export type { ThemeMode as Theme } from '../../../../frontend/themeMode'

const store = createThemeStore(webTheme, flushSync)

export function useTheme() {
  const theme = useSyncExternalStore(store.subscribe, store.getSnapshot)
  return { theme, toggleTheme: store.toggleTheme }
}
