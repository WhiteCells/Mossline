import type { Post } from './types'
import type { ResourceState } from '../../shared/hooks/resource'
import { Text } from '@astryxdesign/core/Text'
import { PageHero } from '../../shared/ui/PageHero'
import { PostsSection } from './PostsSection'

interface ArticlesPageProps {
  resource: ResourceState<Post[]>
  searchQuery: string
  onClearSearch: () => void
}

export function ArticlesPage({
  resource,
  searchQuery,
  onClearSearch,
}: ArticlesPageProps) {
  const posts = resource.data ?? []
  return (
    <>
      <PageHero title="文章归档">
        {resource.status === 'success' && (
          <Text type="supporting" weight="semibold" color="accent">
            共 {posts.length} 篇文章
          </Text>
        )}
      </PageHero>
      <PostsSection
        resource={resource}
        searchQuery={searchQuery}
        onClearSearch={onClearSearch}
      />
    </>
  )
}
