import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { ResourceState } from '../../../shared/hooks/resource'
import { ContentPage } from '../../../shared/ui/ContentPage'
import { PostCollection } from './PostCollection'
import { groupPosts, type PostGroup } from './postFilters'
import type { Post } from './types'

interface GroupedPostsPageProps {
  resource: ResourceState<Post[]>
  groupBy: PostGroup
}

export function GroupedPostsPage({ resource, groupBy }: GroupedPostsPageProps) {
  const [params, setParams] = useSearchParams()
  const groups = useMemo(
    () => groupPosts(resource.data ?? [], groupBy),
    [resource.data, groupBy],
  )
  const requested = params.get('name') ?? ''
  const active = groups.has(requested) ? requested : groups.keys().next().value
  const byTag = groupBy === 'tag'
  const title = byTag ? '标签' : '文章分类'

  return (
    <ContentPage title={title} resource={resource} empty={!groups.size}>
      <VStack gap={0}>
        <HStack
          gap={2}
          wrap="wrap"
          paddingBlock={2}
          className="post-filters"
          role="group"
          aria-label={title}
        >
          {Array.from(groups, ([name, posts]) => (
            <Button
              key={name}
              label={byTag ? `#${name}` : name}
              aria-pressed={active === name}
              variant={active === name ? 'secondary' : 'ghost'}
              size="sm"
              endContent={
                <Text type="supporting" color="inherit">
                  {posts.length}
                </Text>
              }
              onClick={() => setParams({ name })}
            />
          ))}
        </HStack>
        {active && <PostCollection posts={groups.get(active) ?? []} />}
      </VStack>
    </ContentPage>
  )
}
