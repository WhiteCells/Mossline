import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { admin, adminPath, site } from '../sections'
import { createThemeStore } from '../../theme/themeMode'
export type { ThemeMode as Theme } from '../../theme/themeMode'

const section = adminPath.test(window.location.pathname) ? admin : site
const store = createThemeStore(section, flushSync)

export function useTheme() {
  const theme = useSyncExternalStore(store.subscribe, store.getSnapshot)
  return { theme, toggleTheme: store.toggleTheme }
}
