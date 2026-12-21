import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { admin, site } from '../shared/sections.ts'
import { canvas } from './brand.ts'
import { themeHead } from './themeHead.ts'

const template = readFileSync(
  new URL('../../index.html', import.meta.url),
  'utf8',
)
const html = themeHead().transformIndexHtml(template)

function firstPaint(
  pathname: string,
  stored: Record<string, string> | null,
  systemDark: boolean,
) {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
  assert.ok(script)
  const dataset: { theme?: string } = {}
  const meta: { content?: string } = {}
  const icon: { href?: string } = {}
  const tags: Record<string, string>[] = []
  runInNewContext(script, {
    location: { pathname },
    localStorage: {
      getItem(key: string) {
        if (stored === null) throw new Error('storage blocked')
        return stored[key]
      },
    },
    matchMedia: () => ({ matches: systemDark }),
    document: {
      documentElement: { dataset },
      querySelector: (selector: string) =>
        selector === 'meta[name="theme-color"]' ? meta : icon,
      createElement: (tag: string) => ({ tag }),
      head: { append: (tag: Record<string, string>) => tags.push(tag) },
    },
  })
  return { theme: dataset.theme, color: meta.content, icon: icon.href, tags }
}

test('在加载应用前设置主题，标题和简介留给站点配置', () => {
  assert.doesNotMatch(html, /<title>|name="description"/)
  assert.ok(html.indexOf('<script>') < html.indexOf('type="module"'))
})

const preferences = { [site.storageKey]: 'light', [admin.storageKey]: 'dark' }

test('公开页只预加载站点外观，路径包含 admin 不影响路由', () => {
  for (const path of ['/', '/articles/admin', '/administrator']) {
    const paint = firstPaint(path, preferences, true)
    assert.deepEqual(paint, {
      theme: 'light',
      color: canvas[0],
      icon: '/favicon.svg',
      tags: [
        {
          tag: 'link',
          rel: 'preload',
          as: 'fetch',
          crossOrigin: '',
          href: '/api/site/appearance',
        },
      ],
    })
  }
})

test('管理端入口和深链接使用独立主题并禁止索引', () => {
  for (const path of [
    '/admin',
    '/admin/',
    '/admin/login',
    '/admin/posts/1/edit',
  ]) {
    const paint = firstPaint(path, preferences, false)
    assert.deepEqual(paint, {
      theme: 'dark',
      color: canvas[1],
      icon: '/admin/favicon-dark.svg',
      tags: [{ tag: 'meta', name: 'robots', content: 'noindex,nofollow' }],
    })
  }
})

for (const { base, storageKey } of [site, admin]) {
  test(`${base} 遇到无效偏好或存储不可用时跟随系统`, () => {
    assert.equal(
      firstPaint(base, { [storageKey]: 'invalid' }, false).theme,
      'light',
    )
    assert.equal(firstPaint(base, null, true).theme, 'dark')
  })
}
