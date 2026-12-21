import { canvas, type ThemeOptions } from './brand.ts'

/** 由 Vite 在开发和构建时内联，浏览器解析样式表和应用脚本前即可选定主题 */
export function themeHead({ storageKey, base }: ThemeOptions) {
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
        let mode
        try { mode = localStorage.getItem('${storageKey}') } catch {}
        if (mode !== 'light' && mode !== 'dark') {
          mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        }
        document.documentElement.dataset.theme = mode
        document.querySelector('meta[name="theme-color"]').content = mode === 'dark' ? '${dark}' : '${light}'
        document.querySelector('link[rel="icon"]').href = '${base}' + (mode === 'dark' ? 'favicon-dark.svg' : 'favicon.svg')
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
