import { Link } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { PageHero } from '../../shared/ui/PageHero'
import { Icon } from '../../shared/ui/Icon'

export function NotFoundPage() {
  return (
    <PageHero title="找不到该页面" description="请检查网址，或返回首页。">
      <Button
        label="回到首页"
        href="/"
        as={Link}
        variant="primary"
        size="lg"
        icon={<Icon name="arrow" size={17} />}
        className="page-hero-button"
      />
    </PageHero>
  )
}
