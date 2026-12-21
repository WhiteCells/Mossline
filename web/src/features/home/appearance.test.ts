import assert from 'node:assert/strict'
import test from 'node:test'
import {
  defaultAppearance,
  homepageImage,
  parseAppearance,
} from '../../../../frontend/appearance.ts'

test('旧接口和无效字段使用首页默认文案', () => {
  assert.deepEqual(parseAppearance({}), defaultAppearance)
  assert.deepEqual(
    parseAppearance({ homepage_title: ' ', homepage_subtitle: null }),
    defaultAppearance,
  )
  assert.equal(parseAppearance(null), null)
  assert.equal(parseAppearance([]), null)
  assert.equal(parseAppearance({ overlay_enabled: 'false' }), null)
  assert.equal(parseAppearance({ desktop_background_url: 123 }), null)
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
  assert.equal(
    parseAppearance({ homepage_subtitle: '' })?.homepage_subtitle,
    '',
  )
})

test('背景图只选择当前设备的配置，手机端可以使用桌面图', () => {
  const mobileOnly = {
    ...defaultAppearance,
    mobile_background_url: '/mobile.webp',
  }
  const desktopOnly = {
    ...defaultAppearance,
    desktop_background_url: '/desktop.webp',
  }
  assert.equal(homepageImage(mobileOnly, false), '')
  assert.equal(homepageImage(mobileOnly, true), '/mobile.webp')
  assert.equal(homepageImage(desktopOnly, true), '/desktop.webp')
  assert.equal(
    homepageImage(
      { ...desktopOnly, mobile_background_url: '  /mobile.webp ' },
      true,
    ),
    '/mobile.webp',
  )
})
