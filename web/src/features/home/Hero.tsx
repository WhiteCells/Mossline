import { useState } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { SiteAppearance } from './appearance'

export function Hero({ appearance }: { appearance: SiteAppearance }) {
  const desktop = appearance.desktop_background_url
  const mobile = appearance.mobile_background_url || desktop
  const [failed, setFailed] = useState<string[]>([])
  // 按设备显示站点配置的图片，未配置或加载失败时不占位。
  return (
    <header className="journal-intro section-shell">
      <VStack gap={2} className="journal-intro__masthead">
        <Heading level={1} className="journal-title">
          {appearance.homepage_title}
        </Heading>
        {appearance.homepage_subtitle && (
          <Text type="body" color="secondary" className="journal-subtitle">
            {appearance.homepage_subtitle}
          </Text>
        )}
      </VStack>
      {(desktop || mobile) && (
        <picture
          className={`journal-image${appearance.overlay_enabled ? ' has-overlay' : ''}`}
          data-desktop={
            desktop && !failed.includes(desktop) ? 'show' : undefined
          }
          data-mobile={mobile && !failed.includes(mobile) ? 'show' : undefined}
        >
          {mobile && <source media="(max-width: 47.5rem)" srcSet={mobile} />}
          <img
            key={`${desktop}|${mobile}`}
            src={desktop || mobile}
            alt=""
            onError={() => {
              const source = window.matchMedia('(max-width: 47.5rem)').matches
                ? mobile
                : desktop
              setFailed((current) =>
                current.includes(source) ? current : [...current, source],
              )
            }}
          />
        </picture>
      )}
    </header>
  )
}
