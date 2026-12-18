import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultAppearance, parseAppearance } from './appearance.ts'

test('旧接口和无效字段使用首页默认文案', () => {
  assert.deepEqual(parseAppearance({}), defaultAppearance)
  assert.deepEqual(
    parseAppearance({ homepage_title: ' ', homepage_subtitle: null }),
    defaultAppearance,
  )
  assert.equal(parseAppearance(null), null)
})

test('读取自定义首页文案并保留图片设置', () => {
  assert.deepEqual(
    parseAppearance({
      homepage_title: ' 林间笔记 ',
      homepage_subtitle: '写作和生活',
      desktop_background_url: '/cover.webp',
      overlay_enabled: false,
    }),
    {
      ...defaultAppearance,
      homepage_title: '林间笔记',
      homepage_subtitle: '写作和生活',
      desktop_background_url: '/cover.webp',
      overlay_enabled: false,
    },
  )
})

test('明确保存为空的简介保持隐藏', () => {
  assert.equal(parseAppearance({ homepage_subtitle: '' })?.homepage_subtitle, '')
})
