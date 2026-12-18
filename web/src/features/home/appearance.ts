import { isRecord } from '../../shared/api/record.ts'

export interface SiteAppearance {
  homepage_title: string
  homepage_subtitle: string
  desktop_background_url: string
  mobile_background_url: string
  overlay_enabled: boolean
}

export const defaultAppearance: SiteAppearance = {
  homepage_title: 'Mossline',
  homepage_subtitle: '个人博客，写生活与技术。',
  desktop_background_url: '',
  mobile_background_url: '',
  overlay_enabled: true,
}

export function parseAppearance(data: unknown): SiteAppearance | null {
  if (!isRecord(data)) return null
  return {
    homepage_title:
      (typeof data.homepage_title === 'string' && data.homepage_title.trim()) ||
      defaultAppearance.homepage_title,
    homepage_subtitle:
      typeof data.homepage_subtitle === 'string'
        ? data.homepage_subtitle.trim()
        : defaultAppearance.homepage_subtitle,
    desktop_background_url:
      typeof data.desktop_background_url === 'string'
        ? data.desktop_background_url
        : defaultAppearance.desktop_background_url,
    mobile_background_url:
      typeof data.mobile_background_url === 'string'
        ? data.mobile_background_url
        : defaultAppearance.mobile_background_url,
    overlay_enabled:
      typeof data.overlay_enabled === 'boolean'
        ? data.overlay_enabled
        : defaultAppearance.overlay_enabled,
  }
}
