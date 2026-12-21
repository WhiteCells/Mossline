import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer, type ViteDevServer } from 'vite'
import type { ResourceState } from '../../../shared/hooks/resource'
import { normalizePost } from './normalizePost.ts'
import type { PostGroup } from './postFilters'
import type { Post } from './types'

let vite: ViteDevServer

before(async () => {
  vite = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  })
})

after(async () => {
  await vite?.close()
})

const loading: ResourceState<Post[]> = {
  status: 'loading',
  data: null,
  error: null,
  retry() {},
}

async function renderGroup(
  groupBy: PostGroup,
  name: string,
  resource: ResourceState<Post[]>,
) {
  const { GroupedPostsPage } = await vite.ssrLoadModule(
    '/src/features/posts/site/GroupedPostsPage.tsx',
  )
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: ['/?name=' + encodeURIComponent(name)] },
      createElement(GroupedPostsPage, { groupBy, resource }),
    ),
  )
}

test('a pending list does not render filters, entries or the empty state', async () => {
  const html = await renderGroup('tag', '旅行', loading)
  assert.match(html, /role="status"/)
  assert.doesNotMatch(html, /暂无内容|post-filters|<article/)
})

test('a failed list offers retry without reporting an empty collection', async () => {
  const html = await renderGroup('category', '', {
    status: 'error',
    data: null,
    error: new Error('请求失败'),
    retry() {},
  })
  assert.match(html, /请求失败/)
  assert.match(html, /重新加载/)
  assert.doesNotMatch(html, /暂无内容|post-filters|<article/)
})

test('the archive count matches the search results before pagination', async () => {
  const { ArticlesPage } = await vite.ssrLoadModule(
    '/src/features/posts/site/ArticlesPage.tsx',
  )
  const resource = {
    status: 'success',
    data: Array.from({ length: 12 }, (_, id) =>
      normalizePost({ id, title: id === 0 ? '随笔' : '技术文章' + id }),
    ),
    error: null,
    retry() {},
  }
  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(ArticlesPage, {
        searchQuery: '技术',
        resource,
        onClearSearch() {},
      }),
    ),
  )
  assert.match(html, /共 11 篇文章/)
  assert.equal(html.match(/<article/g)?.length, 10)
  assert.doesNotMatch(html, /随笔/)
  assert.match(html, /加载更多文章/)
})

test('the requested group renders directly and missing metadata leaves no placeholder', async () => {
  const resource: ResourceState<Post[]> = {
    status: 'success',
    error: null,
    retry() {},
    data: [
      normalizePost({
        id: 1,
        title: '第一篇',
        category: '生活',
        tags: ['旅行'],
        cover: '/uploads/1.jpg',
        published_at: '2026-01-02',
      }),
      normalizePost({
        id: 2,
        title: '第二篇',
        category: '技术',
        tags: ['教程'],
      }),
    ],
  }
  for (const group of ['category', 'tag'] as const) {
    const html = await renderGroup(
      group,
      group === 'tag' ? '教程' : '技术',
      resource,
    )
    assert.match(html, /第二篇/)
    assert.doesNotMatch(html, /第一篇|<img|<time|未标注日期|尚未发布/)
  }
})

test('a closed search has no dialog or saved search field in the page', async () => {
  const { SearchDialog } = await vite.ssrLoadModule(
    '/src/features/posts/site/SearchDialog.tsx',
  )
  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(SearchDialog, {
        open: false,
        resource: loading,
        initialQuery: '上次搜索',
      }),
    ),
  )
  assert.equal(html, '')
})

test('about page uses the configured title before the body arrives', async () => {
  const { AboutPage } = await vite.ssrLoadModule(
    '/src/features/about/site/AboutPage.tsx',
  )
  const html = renderToStaticMarkup(
    createElement(AboutPage, { siteTitle: '自定义博客' }),
  )
  assert.match(html, /关于 自定义博客/)
  assert.doesNotMatch(html, /Mossline|尚未发布|暂无关于内容/)
})
