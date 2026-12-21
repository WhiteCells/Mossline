export interface HomepageText {
  homepage_title: string
  homepage_subtitle: string
}

export interface SiteAppearance extends HomepageText {
  desktop_background_url: string
  mobile_background_url: string
  overlay_enabled: boolean
}

export const defaultHomepageTitle = 'Mossline'
export const defaultHomepageSubtitle = '个人博客，写生活与技术。'

export const defaultAppearance: SiteAppearance = {
  homepage_title: defaultHomepageTitle,
  homepage_subtitle: defaultHomepageSubtitle,
  desktop_background_url: '',
  mobile_background_url: '',
  overlay_enabled: true,
}

/** 旧接口缺少简介时使用默认值，明确清空的简介保留为空 */
export function normalizeHomepageText(data: {
  homepage_title?: unknown
  homepage_subtitle?: unknown
}): HomepageText {
  return {
    homepage_title:
      (typeof data.homepage_title === 'string' && data.homepage_title.trim()) ||
      defaultHomepageTitle,
    homepage_subtitle:
      typeof data.homepage_subtitle === 'string'
        ? data.homepage_subtitle.trim()
        : defaultHomepageSubtitle,
  }
}

/** 外观接口的历史版本可以缺少字段。失效的配置不能被当作空表单保存。 */
export function parseAppearance(data: unknown): SiteAppearance | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const fields = data as Record<string, unknown>
  const {
    desktop_background_url = defaultAppearance.desktop_background_url,
    mobile_background_url = defaultAppearance.mobile_background_url,
    overlay_enabled = defaultAppearance.overlay_enabled,
  } = fields
  if (
    typeof desktop_background_url !== 'string' ||
    typeof mobile_background_url !== 'string' ||
    typeof overlay_enabled !== 'boolean'
  )
    return null
  return {
    ...normalizeHomepageText(fields),
    desktop_background_url,
    mobile_background_url,
    overlay_enabled,
  }
}

/** 手机沿用桌面图，只有手机图时不向桌面端发起请求 */
export function homepageImage(appearance: SiteAppearance, mobile: boolean) {
  return (
    (mobile && appearance.mobile_background_url.trim()) ||
    appearance.desktop_background_url.trim()
  )
}
