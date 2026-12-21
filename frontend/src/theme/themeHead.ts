import { admin, adminPath, site } from '../shared/sections.ts'
import { canvas } from './brand.ts'

/** 由 Vite 在开发和构建时内联，浏览器解析样式表和应用脚本前即可选定主题 */
export function themeHead() {
  const [light, dark] = canvas
  return {
    name: 'mossline-theme-head',
    transformIndexHtml(html: string) {
      return html.replace(
        '<!-- theme -->',
        `<meta name="theme-color" />
    <link rel="icon" type="image/svg+xml" />
    <script>
      (() => {
        const isAdmin = ${adminPath}.test(location.pathname)
        const { storageKey, base } = isAdmin ? ${JSON.stringify(admin)} : ${JSON.stringify(site)}
        let mode
        try { mode = localStorage.getItem(storageKey) } catch {}
        if (mode !== 'light' && mode !== 'dark') {
          mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        }
        document.documentElement.dataset.theme = mode
        document.querySelector('meta[name="theme-color"]').content = mode === 'dark' ? '${dark}' : '${light}'
        document.querySelector('link[rel="icon"]').href = base + (mode === 'dark' ? 'favicon-dark.svg' : 'favicon.svg')
        if (isAdmin) {
          const robots = document.createElement('meta')
          robots.name = 'robots'
          robots.content = 'noindex,nofollow'
          document.head.append(robots)
        } else {
          const appearance = document.createElement('link')
          appearance.rel = 'preload'
          appearance.as = 'fetch'
          appearance.crossOrigin = ''
          appearance.href = '/api/site/appearance'
          document.head.append(appearance)
        }
      })()
    </script>
    <style>
      html[data-theme="dark"] { color-scheme: dark }
      html[data-theme="light"] { color-scheme: light }
      html { background-color: var(--color-background-body, light-dark(${light}, ${dark})) }
    </style>`,
      )
    },
  }
}
