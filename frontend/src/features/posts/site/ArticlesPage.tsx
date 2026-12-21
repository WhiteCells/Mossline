import { useMemo } from 'react'
import type { Post } from './types'
import type { ResourceState } from '../../../shared/hooks/resource'
import { Text } from '@astryxdesign/core/Text'
import { ContentPage } from '../../../shared/ui/ContentPage'
import { PostsSection } from './PostsSection'
import { filterPosts } from './postFilters'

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
  const query = searchQuery.trim()
  const posts = useMemo(
    () => filterPosts(resource.data ?? [], query),
    [resource.data, query],
  )
  return (
    <ContentPage
      title="文章归档"
      resource={resource}
      summary={
        resource.status === 'success' && (
          <Text type="supporting" weight="semibold" color="accent">
            共 {posts.length} 篇文章
          </Text>
        )
      }
    >
      <PostsSection
        key={query}
        posts={posts}
        searchQuery={query}
        onClearSearch={onClearSearch}
      />
    </ContentPage>
  )
}
