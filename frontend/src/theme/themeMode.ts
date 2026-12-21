import { canvas } from './brand.ts'

export type ThemeMode = 'light' | 'dark'

/** React 直接沿用首屏已经应用的模式，只在用户操作时保存偏好 */
export function createThemeStore(
  { storageKey, base }: { storageKey: string; base: string },
  flush: (update: () => void) => void,
) {
  let mode: ThemeMode =
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  const listeners = new Set<() => void>()
  let transition: ViewTransition | undefined

  function update() {
    mode = mode === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(storageKey, mode)
    } catch {
      // 禁用存储时仍允许当前页面切换模式
    }
    document.documentElement.dataset.theme = mode
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', mode === 'dark' ? canvas[1] : canvas[0])
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute(
        'href',
        base + (mode === 'dark' ? 'favicon-dark.svg' : 'favicon.svg'),
      )
    listeners.forEach((listener) => listener())
  }

  function toggleTheme() {
    if (transition) {
      transition.skipTransition()
      void transition.updateCallbackDone.then(update, update)
      return
    }
    if (
      !document.startViewTransition ||
      document.hidden ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      update()
      return
    }
    transition = document.startViewTransition(() => flush(update))
    void transition.ready.catch(() => {})
    const clear = () => {
      transition = undefined
    }
    void transition.finished.then(clear, clear)
  }

  return {
    getSnapshot: () => mode,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    toggleTheme,
  }
}
