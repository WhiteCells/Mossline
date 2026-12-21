import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizePost } from './normalizePost.ts'
import { filterPosts, groupPosts } from './postFilters.ts'
import { getPosts, getRecentPosts } from './posts.ts'

test('首页只读取六篇文章，归档继续读取后续分页', async (t) => {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { origin: 'http://localhost:5173' } },
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'window')
  })
  const paths: string[] = []
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    paths.push(path)
    const page = new URL(path, window.location.origin).searchParams.get('page')
    return Response.json({
      code: 200,
      data: { items: [{ id: page }], pagination: { total_pages: 2 } },
    })
  })
  const { signal } = new AbortController()
  await getRecentPosts(signal)
  assert.deepEqual(paths, ['/api/post?page=1&size=6'])
  const archive = await getPosts({ signal })
  assert.deepEqual(
    archive.map((post) => post.id),
    ['1', '2'],
  )
  assert.deepEqual(paths.slice(1), [
    '/api/post?page=1&size=200',
    '/api/post?page=2&size=200',
  ])
})

test('normalizePost preserves valid public post fields', () => {
  const post = normalizePost({
    id: 7,
    title: '一篇文章',
    slug: 'a-post',
    desc: '摘要',
    category: { id: 2, name: '技术' },
    tags: [{ id: 3, name: 'React' }, '随笔'],
    content: '# 正文',
    reading_time: 4,
    view_count: 12,
    comments_count: 3,
    cover: '/uploads/cover.png',
    published_at: '2026-09-02T00:00:00Z',
  })

  assert.equal(post.category, '技术')
  assert.deepEqual(post.tags, ['React', '随笔'])
  assert.equal(post.reading_time, 4)
  assert.equal(post.view_count, 12)
  assert.equal(post.comments_count, 3)
  assert.equal(post.cover, '/uploads/cover.png')
  assert.equal(post.published_at, '2026-09-02T00:00:00Z')
})

test('normalizePost accepts an uncategorized post and discards invalid tags', () => {
  const post = normalizePost({
    category: null,
    tags: [null, {}, { name: null }, 7, false, '', '旅行', { name: '日常' }],
    content: 'x'.repeat(501),
    view_count: null,
    comments_count: undefined,
    cover: null,
  })

  assert.equal(post.category, '未分类')
  assert.deepEqual(post.tags, ['旅行', '日常'])
  assert.equal(post.reading_time, 2)
  assert.equal(post.view_count, 0)
  assert.equal(post.comments_count, 0)
  assert.equal(post.cover, '')
  assert.equal(post.published_at, null)
})

test('normalizePost gives display fields safe values for malformed input', () => {
  const post = normalizePost({
    desc: null,
    description: '备用摘要',
    category: { name: 123 },
    tags: 'not-an-array',
    content: null,
    reading_time: -1,
    view_count: Number.POSITIVE_INFINITY,
    comments_count: '5',
    cover: 42,
    published_at: 123,
  })

  assert.equal(post.desc, '备用摘要')
  assert.equal(post.category, '未分类')
  assert.deepEqual(post.tags, [])
  assert.equal(post.content, '')
  assert.equal(post.reading_time, 1)
  assert.equal(post.view_count, 0)
  assert.equal(post.comments_count, 5)
  assert.equal(post.cover, '')
  assert.equal(post.published_at, null)
  assert.doesNotThrow(() => post.view_count.toLocaleString())
})

test('only usable cover URLs reach the article and collection views', () => {
  assert.equal(normalizePost({ cover: 'code' }).cover, '')
  assert.equal(normalizePost({ cover: 'javascript:test' }).cover, '')
  assert.equal(
    normalizePost({ cover: ' https://example.org/cover.jpg ' }).cover,
    'https://example.org/cover.jpg',
  )
})

test('groups retain post order and count each post once per tag', () => {
  const first = normalizePost({
    title: '第一篇',
    category: '技术',
    tags: ['React', { name: 'React' }, 'UI'],
  })
  const second = normalizePost({ category: '随笔', tags: ['React'] })
  const third = normalizePost({ category: '技术' })
  const posts = [first, second, third]
  assert.deepEqual(
    [...groupPosts(posts, 'category')],
    [
      ['技术', [first, third]],
      ['随笔', [second]],
    ],
  )
  assert.deepEqual(
    [...groupPosts(posts, 'tag')],
    [
      ['React', [first, second]],
      ['UI', [first]],
    ],
  )
})

test('search suggestions and results match the same title, summary, category and tags', () => {
  const posts = [
    normalizePost({ title: 'React 入门' }),
    normalizePost({ desc: 'React 实例' }),
    normalizePost({ category: 'React' }),
    normalizePost({ tags: ['React'] }),
    normalizePost({ title: '其他' }),
  ]
  assert.deepEqual(filterPosts(posts, ' REACT '), posts.slice(0, 4))
  assert.deepEqual(filterPosts(posts, '  '), posts)
  assert.deepEqual(filterPosts(posts, '不存在'), [])
})
