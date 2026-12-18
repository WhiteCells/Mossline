import { AsyncState } from '../../shared/ui/AsyncState'
import { MarkdownContent } from '../../shared/ui/MarkdownContent'
import { PageHero } from '../../shared/ui/PageHero'
import { useAsyncResource } from '../../shared/hooks/useAsyncResource'
import { getAbout } from './getAbout'

export function AboutPage() {
  const resource = useAsyncResource(getAbout)
  return (
    <>
      <PageHero title="关于 Mossline" />
      <section className="inner-page section-shell about-live">
        <AsyncState
          status={resource.status}
          error={resource.error}
          empty={!resource.data?.content.trim()}
          emptyTitle={
            resource.data === null ? '关于页尚未发布' : '暂无关于内容'
          }
          onRetry={resource.retry}
        >
          <MarkdownContent>{resource.data?.content}</MarkdownContent>
        </AsyncState>
      </section>
    </>
  )
}
