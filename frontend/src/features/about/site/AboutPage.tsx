import { ContentPage } from '../../../shared/ui/ContentPage'
import { MarkdownContent } from '../../../shared/markdown/MarkdownContent'
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource'
import { getAbout } from './getAbout'

export function AboutPage({ siteTitle }: { siteTitle: string }) {
  const resource = useAsyncResource(getAbout)
  return (
    <ContentPage
      title={`关于 ${siteTitle}`}
      className="about-live"
      resource={resource}
      empty={!resource.data?.content.trim()}
      emptyTitle={resource.data === null ? '关于页尚未发布' : '暂无关于内容'}
    >
      <MarkdownContent>{resource.data?.content}</MarkdownContent>
    </ContentPage>
  )
}
