import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

function getInitialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem('mossline-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // 隐私模式下沿用系统主题。
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#1c1c1c' : '#f3eee4')
  document
    .querySelector<HTMLLinkElement>('link[rel="icon"]')
    ?.setAttribute('href', theme === 'dark' ? '/favicon-dark.svg' : '/favicon.svg')
}

// 在首屏渲染前同步画布和浏览器主题色。
export function initializeTheme() {
  applyTheme(getInitialTheme())
}

let themeTransition: ViewTransition | undefined

export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  useLayoutEffect(() => {
    applyTheme(theme)
    try {
      window.localStorage.setItem('mossline-theme', theme)
    } catch {
      // 禁止本地存储时仍可在本次会话中切换主题。
    }
  }, [theme])

  function toggleTheme() {
    const update = () =>
      setTheme((current) => (current === 'light' ? 'dark' : 'light'))
    if (themeTransition) {
      // 等待尚未提交的主题更新，再处理快速连续点击。
      themeTransition.skipTransition()
      void themeTransition.updateCallbackDone.then(update, update)
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
    } else if (document.startViewTransition && !document.hidden) {
      themeTransition = document.startViewTransition(() => flushSync(update))
      void themeTransition.ready.catch(() => {})
      const clear = () => {
        themeTransition = undefined
      }
      void themeTransition.finished.then(clear, clear)
    } else {
      update()
    }
  }

  return { theme, toggleTheme }
}
