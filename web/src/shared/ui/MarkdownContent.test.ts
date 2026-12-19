import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import type { ComponentType } from 'react'
import type { ViteDevServer } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let markdownContent: ComponentType<{ children?: string }>
let vite: ViteDevServer

before(async () => {
  vite = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  })
  const module = await vite.ssrLoadModule('/src/shared/ui/MarkdownContent.tsx')
  markdownContent = module.MarkdownContent
})

after(async () => {
  await vite?.close()
})

function render(markdown: string) {
  return renderToStaticMarkup(createElement(markdownContent, null, markdown))
}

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
  assert.match(html, /class="markdown-code-block__language">JavaScript<\/span>/)
  assert.match(html, /class="markdown-code-block__copy"[^>]*aria-label="复制"/)
  assert.match(html, /class="hljs-keyword"[^>]*>const<\/span>/)
  assert.match(html, /class="hljs-number"[^>]*>42<\/span>/)
})

test('shows readable names for common aliases and unknown languages', () => {
  const typescript = render('```typescript\nconst answer: number = 42\n```')
  const unknown = render('```my-language\nhello\n```')

  assert.match(
    typescript,
    /class="markdown-code-block__language">TypeScript<\/span>/,
  )
  assert.match(
    unknown,
    /class="markdown-code-block__language">My Language<\/span>/,
  )
})

test('keeps unlabeled code blocks free of an empty language header', () => {
  const html = render('```\nplain text\n```')

  assert.doesNotMatch(html, /markdown-code-block__language/)
  assert.match(html, /class="markdown-code-block hljs"/)
  assert.match(html, /class="markdown-code-block__copy"/)
})
