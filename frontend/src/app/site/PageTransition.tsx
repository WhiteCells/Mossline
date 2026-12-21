import type { ReactNode } from 'react'
import { Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Routes, useLocation, useNavigationType } from 'react-router-dom'
import { LoadingState } from '../../shared/ui/AsyncState'

interface PageTransitionProps {
  children: ReactNode
}

/** 路径切换立即显示新页面，筛选和页内链接不会重播入场动画。 */
export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const mainRef = useRef<HTMLElement>(null)
  const positions = useRef(new Map<string, number>())
  const previous = useRef(location)
  const scrollPosition = useRef(window.scrollY)

  useEffect(() => {
    const restoration = window.history.scrollRestoration
    const record = () => {
      scrollPosition.current = window.scrollY
    }
    window.history.scrollRestoration = 'manual'
    window.addEventListener('scroll', record, { passive: true })
    return () => {
      window.history.scrollRestoration = restoration
      window.removeEventListener('scroll', record)
    }
  }, [])

  useLayoutEffect(() => {
    const last = previous.current
    if (location === last) return
    previous.current = location

    // 路由切换可能缩短文档，保存切换前的滚动位置。
    positions.current.set(last.key, scrollPosition.current)
    if (positions.current.size > 100) {
      const oldest = positions.current.keys().next().value
      if (oldest !== undefined) positions.current.delete(oldest)
    }

    const changedPath = last.pathname !== location.pathname
    if (changedPath) mainRef.current?.focus({ preventScroll: true })
    const saved =
      navigationType === 'POP' && positions.current.get(location.key)
    if (typeof saved === 'number') {
      window.scrollTo({ top: saved, behavior: 'instant' })
    } else {
      let anchor: HTMLElement | null = null
      if (location.hash) {
        try {
          anchor = document.getElementById(
            decodeURIComponent(location.hash.slice(1)),
          )
        } catch {
          // 非法编码的锚点按普通页面跳转处理。
        }
      }
      if (anchor) anchor.scrollIntoView({ behavior: 'instant' })
      else if (changedPath) window.scrollTo({ top: 0, behavior: 'instant' })
    }
    scrollPosition.current = window.scrollY
  }, [location, navigationType])

  useEffect(() => {
    if (navigationType !== 'POP') return
    const target = positions.current.get(location.key)
    if (target === undefined || Math.abs(window.scrollY - target) < 2) return

    // 异步内容未撑开页面时，等待内容加载后再恢复阅读位置。
    const observer = new ResizeObserver(() => {
      window.scrollTo({ top: target, behavior: 'instant' })
      if (Math.abs(window.scrollY - target) < 2) stop()
    })
    const stop = () => {
      observer.disconnect()
      window.clearTimeout(timeout)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
    const timeout = window.setTimeout(stop, 2000)
    observer.observe(document.body)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
    return stop
  }, [location.key, navigationType])

  return (
    <main
      ref={mainRef}
      id="main-content"
      tabIndex={-1}
      className="page-content"
    >
      <section
        key={location.pathname}
        className="route-content"
        aria-label="页面内容"
      >
        <Suspense fallback={<LoadingState />}>
          <Routes>{children}</Routes>
        </Suspense>
      </section>
    </main>
  )
}
