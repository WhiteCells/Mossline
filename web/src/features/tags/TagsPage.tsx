import type { Post } from '../posts/types'
import type { ResourceState } from '../../shared/hooks/resource'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { PageHero } from '../../shared/ui/PageHero'
import { AsyncState } from '../../shared/ui/AsyncState'
import { PostCollection } from '../posts/PostCollection'

interface TagsPageProps {
  resource: ResourceState<Post[]>
}

export function TagsPage({ resource }: TagsPageProps) {
  const { status, error, retry } = resource
  const posts = useMemo(() => resource.data ?? [], [resource.data])
  const [params, setParams] = useSearchParams()
  const tags = useMemo<string[]>(
    () => [...new Set(posts.flatMap((post) => post.tags))],
    [posts],
  )
  const requested = params.get('name') ?? ''
  const active = tags.includes(requested) ? requested : tags[0] || ''
  const counts = Object.fromEntries(
    tags.map((tag) => [
      tag,
      posts.filter((post) => post.tags.includes(tag)).length,
    ]),
  )
  const filtered = posts.filter((post) => post.tags.includes(active))

  return (
    <>
      <PageHero title="标签" />
      <section className="inner-page section-shell">
        <AsyncState
          status={status}
          error={error}
          empty={status === 'success' && tags.length === 0}
          onRetry={retry}
        >
          <VStack gap={6}>
            <HStack gap={2} wrap="wrap" className="tags-overview">
              {tags.map((tag) => (
                <Button
                  key={tag}
                  label={`#${tag}`}
                  aria-pressed={active === tag}
                  variant={active === tag ? 'secondary' : 'ghost'}
                  size="sm"
                  endContent={
                    <Text type="supporting" color="inherit">
                      {counts[tag]}
                    </Text>
                  }
                  onClick={() => setParams({ name: tag })}
                />
              ))}
            </HStack>
            <HStack
              justify="between"
              align="end"
              wrap="wrap"
              gap={3}
              className="collection-heading"
            >
              <VStack gap={0.5}>
                <Text type="supporting" color="secondary">
                  正在浏览标签
                </Text>
                <Heading level={2}>#{active}</Heading>
              </VStack>
              <Text type="supporting" color="secondary">
                {filtered.length} 篇文章
              </Text>
            </HStack>
            <PostCollection
              posts={filtered}
              emptyTitle={`“${active}” 暂无文章`}
            />
          </VStack>
        </AsyncState>
      </section>
    </>
  )
}
