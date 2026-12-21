import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { adminTheme, canvas, webTheme } from '../../../frontend/brand.ts'
import { themeHead } from '../../../frontend/themeHead.ts'

for (const [app, options] of [
  ['web', webTheme],
  ['admin', adminTheme],
] as const) {
  const template = readFileSync(
    new URL(`../../../${app}/index.html`, import.meta.url),
    'utf8',
  )
  const html = themeHead(options).transformIndexHtml(template)

  function firstPaint(stored: string | null, systemDark: boolean) {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
    assert.ok(script)
    const dataset: { theme?: string } = {}
    const meta: { content?: string } = {}
    const icon: { href?: string } = {}
    const localStorage = {
      getItem(key: string) {
        if (stored === null) throw new Error('storage blocked')
        return key === options.storageKey ? stored : undefined
      },
    }
    runInNewContext(script, {
      localStorage,
      matchMedia: () => ({ matches: systemDark }),
      document: {
        documentElement: { dataset },
        querySelector: (selector: string) =>
          selector === 'meta[name="theme-color"]' ? meta : icon,
      },
    })
    return [dataset.theme, meta.content, icon.href]
  }

  test(`${app} 在加载应用前使用保存的主题和站点图标，文案留给站点配置`, () => {
    assert.doesNotMatch(html, /<title>|name="description"/)
    assert.ok(html.indexOf('<script>') < html.indexOf('type="module"'))
    assert.deepEqual(firstPaint('light', true), [
      'light',
      canvas[0],
      options.base + 'favicon.svg',
    ])
    assert.deepEqual(firstPaint('dark', false), [
      'dark',
      canvas[1],
      options.base + 'favicon-dark.svg',
    ])
  })

  test(`${app} 遇到无效偏好或存储不可用时跟随系统`, () => {
    assert.equal(firstPaint('invalid', false)[0], 'light')
    assert.equal(firstPaint(null, true)[0], 'dark')
  })
}
