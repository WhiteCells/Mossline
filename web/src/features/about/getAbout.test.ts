import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { getAbout } from './getAbout.ts'

beforeEach(() => {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { origin: 'http://localhost:5173' } },
  })
})

afterEach(() => {
  mock.restoreAll()
  Reflect.deleteProperty(globalThis, 'window')
})

test('已发布的关于页返回原始 Markdown 正文', async () => {
  const content = '## 关于 Mossline\n\n博客介绍'
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 200, data: { content } }),
  )
  assert.deepEqual(await getAbout(), { content })
})

test('未发布的关于页作为空状态处理', async () => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { code: 404, data: null, msg: '资源不存在', error_code: 'NOT_FOUND' },
      { status: 404 },
    ),
  )
  assert.equal(await getAbout(), null)
})

test('接口未注册、服务故障和无效数据仍作为错误处理', async () => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { code: 404, msg: '接口不存在', error_code: 'ROUTE_NOT_FOUND' },
      { status: 404 },
    ),
  )
  await assert.rejects(getAbout(), { status: 404, message: '接口不存在' })

  mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 500, msg: '服务器错误' }, { status: 500 }),
  )
  await assert.rejects(getAbout(), { status: 500, message: '服务器错误' })

  mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 200, data: { content: {} } }),
  )
  await assert.rejects(getAbout(), /无效的关于页数据/)
})
