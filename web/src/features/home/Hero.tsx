import { useState } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import {
  homepageImage,
  type SiteAppearance,
} from '../../../../frontend/appearance'

export function Hero({ appearance }: { appearance: SiteAppearance }) {
  const mobile = useMediaQuery('(max-width: 47.5rem)')
  const image = homepageImage(appearance, mobile)
  const [failedImage, setFailedImage] = useState<string>()

  return (
    <header className="journal-intro section-shell">
      <VStack gap={2} hAlign="start">
        <Heading level={1} className="journal-title">
          {appearance.homepage_title}
        </Heading>
        {appearance.homepage_subtitle && (
          <Text type="body" color="secondary" className="journal-subtitle">
            {appearance.homepage_subtitle}
          </Text>
        )}
      </VStack>
      {image && failedImage !== image && (
        <figure
          className="journal-image"
          data-mobile={mobile}
          data-overlay={appearance.overlay_enabled}
        >
          <img
            key={image}
            src={image}
            alt=""
            fetchPriority="high"
            onError={() => setFailedImage(image)}
          />
        </figure>
      )}
    </header>
  )
}
