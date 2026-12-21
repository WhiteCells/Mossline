import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { resolveThemeTokens } from '@astryxdesign/core/theme'
import { createElement } from 'react'
import type { ComponentType } from 'react'
import type { ViteDevServer } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import type { renderMermaid as renderDiagram } from '../../../../frontend/mermaid'
import { mosslineTheme } from '../../theme/mossline.js'

let markdownContent: ComponentType<{ children?: string }>
let renderMermaid: typeof renderDiagram
let vite: ViteDevServer

before(async () => {
  vite = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  })
  const module = await vite.ssrLoadModule('/src/shared/ui/MarkdownContent.tsx')
  markdownContent = module.MarkdownContent
  const renderer = await vite.ssrLoadModule(
    fileURLToPath(new URL('../../../../frontend/mermaid.ts', import.meta.url)),
  )
  renderMermaid = renderer.renderMermaid
})

after(async () => {
  await vite?.close()
})

function render(markdown: string) {
  return renderToStaticMarkup(createElement(markdownContent, null, markdown))
}

function diagramTheme(mode: 'light' | 'dark') {
  const tokens = resolveThemeTokens(mosslineTheme, { mode })
  return { mode, token: (name: string) => tokens[name] ?? '' }
}

test('只有 Mermaid 围栏交给绘图组件，加载时不闪现源码', () => {
  const html = render(
    '```mermaid\ngraph TD\nA-->B\n```\n\n~~~Mermaid\nsequenceDiagram\n~~~\n\n`mermaid`',
  )
  assert.equal(html.match(/class="markdown-mermaid"/g)?.length, 2)
  assert.doesNotMatch(html, /<pre|graph TD|sequenceDiagram/)
  assert.match(html, /<code>mermaid<\/code>/)
})

test('Mermaid 渲染为独立的 SVG 图片，保留中文标签和当前主题配色', async () => {
  const source = 'flowchart LR\n  accTitle: 发布流程\n  A[起草] --> B[发布]'
  for (const mode of ['light', 'dark'] as const) {
    const theme = diagramTheme(mode)
    const image = await renderMermaid(source, theme)
    assert.ok(typeof image !== 'string')
    assert.equal(image.alt, '发布流程')
    assert.ok(image.width > 0 && image.height > 0)
    assert.match(image.src, /^data:image\/svg\+xml/)
    const svg = decodeURIComponent(image.src.slice(image.src.indexOf(',') + 1))
    assert.match(svg, /<svg .*起草.*发布.*<\/svg>/s)
    assert.ok(svg.includes(theme.token('--color-success-muted')))
  }
})

test('Mermaid 语法错误指明行号，同页的后续图表可以继续渲染', async () => {
  const theme = diagramTheme('light')
  const invalid = await renderMermaid('flowchart TD\nA -->', theme)
  assert.ok(typeof invalid === 'string')
  assert.match(invalid, /第 2 行/)
  const next = await renderMermaid('sequenceDiagram\n  甲->>乙: 你好', theme)
  assert.ok(typeof next !== 'string')
  assert.match(decodeURIComponent(next.src), /你好/)
})

test('保留有序列表的起始编号，以及列表内嵌套的无序条目', () => {
  const html = render('9. 选定路线\n10. 出发\n    - 起点\n    - 终点')
  assert.match(html, /<ol start="9">\s*<li>选定路线<\/li>/)
  assert.match(
    html,
    /<li>出发\s*<ul>\s*<li>起点<\/li>\s*<li>终点<\/li>\s*<\/ul>\s*<\/li>/,
  )
})

test('同级混合列表只有任务项使用复选框，完成状态和普通条目保持不变', () => {
  const html = render('- 普通条目\n- [x] 已完成\n- [ ] 待处理')
  assert.match(html, /<li>普通条目<\/li>/)
  assert.equal(html.match(/class="task-list-item"/g)?.length, 2)
  assert.equal(html.match(/type="checkbox"/g)?.length, 2)
  assert.equal(html.match(/checked=""/g)?.length, 1)
  assert.match(html, /<input [^>]*checked=""[^>]*> 已完成/)
})

test('renders inline math with KaTeX and accessible MathML', () => {
  const html = render(String.raw`Euler 恒等式：$e^{i\pi}+1=0$。`)

  assert.match(html, /class="katex"/)
  assert.match(html, /<math/)
  assert.match(html, /encoding="application\/x-tex"/)
  assert.match(html, /e\^\{i\\pi\}\+1=0/)
})

test('renders display math in a scrollable KaTeX block', () => {
  const html = render(String.raw`$$
\int_0^1 x^2 \, dx
$$`)

  assert.match(html, /class="katex-display"/)
  assert.match(html, /class="katex"/)
  assert.match(html, /<math[^>]*display="block"/)
  assert.match(html, /\\int_0\^1 x\^2 \\, dx/)
})

test('preserves code language and renders syntax-highlighted tokens', () => {
  const html = render('```js\nconst answer = 42\n```')

  assert.match(html, /class="hljs language-js"/)
  assert.match(html, /markdown-code-block__language"[^>]*>JavaScript<\/span>/)
  assert.match(html, /<button[^>]*>[\s\S]*复制[\s\S]*<\/button>/)
  assert.match(html, /class="hljs-keyword"[^>]*>const<\/span>/)
  assert.match(html, /class="hljs-number"[^>]*>42<\/span>/)
})

test('shows readable names for common aliases and unknown languages', () => {
  const typescript = render('```typescript\nconst answer: number = 42\n```')
  const unknown = render('```my-language\nhello\n```')

  assert.match(
    typescript,
    /markdown-code-block__language"[^>]*>TypeScript<\/span>/,
  )
  assert.match(
    unknown,
    /markdown-code-block__language"[^>]*>My Language<\/span>/,
  )
})

test('keeps unlabeled code blocks free of an empty language header', () => {
  const html = render('```\nplain text\n```')

  assert.doesNotMatch(html, /markdown-code-block__language/)
  assert.match(html, /class="markdown-code-block"/)
  assert.match(html, /<button[^>]*>[\s\S]*复制[\s\S]*<\/button>/)
})
