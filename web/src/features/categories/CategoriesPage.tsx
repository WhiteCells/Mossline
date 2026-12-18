import type { Post } from '../posts/types'
import type { ResourceState } from '../../shared/hooks/resource'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { AsyncState } from '../../shared/ui/AsyncState'
import { PageHero } from '../../shared/ui/PageHero'
import { PostCollection } from '../posts/PostCollection'

interface CategoriesPageProps {
  resource: ResourceState<Post[]>
}

export function CategoriesPage({ resource }: CategoriesPageProps) {
  const { status, error, retry } = resource
  const posts = useMemo(() => resource.data ?? [], [resource.data])
  const [params, setParams] = useSearchParams()
  const categoryNames = useMemo<string[]>(
    () => [...new Set(posts.map((post) => post.category))],
    [posts],
  )
  const requested = params.get('name') ?? ''
  const active = categoryNames.includes(requested)
    ? requested
    : categoryNames[0]
  const filtered = posts.filter((post) => post.category === active)

  return (
    <>
      <PageHero title="文章分类" />
      <section className="inner-page section-shell">
        <AsyncState
          status={status}
          error={error}
          empty={status === 'success' && categoryNames.length === 0}
          onRetry={retry}
        >
          <VStack gap={6}>
            <HStack gap={1} wrap="wrap" className="category-overview">
              {categoryNames.map((category) => {
                const count = posts.filter(
                  (post) => post.category === category,
                ).length
                return (
                  <Button
                    key={category}
                    label={category}
                    aria-pressed={active === category}
                    variant={active === category ? 'secondary' : 'ghost'}
                    size="sm"
                    endContent={
                      <Text type="supporting" color="inherit">
                        {count}
                      </Text>
                    }
                    onClick={() => setParams({ name: category })}
                  />
                )
              })}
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
                  当前分类
                </Text>
                <Heading level={2}>{active}</Heading>
              </VStack>
              <Text type="supporting" color="secondary">
                {filtered.length} 篇文章
              </Text>
            </HStack>
            <PostCollection posts={filtered} />
          </VStack>
        </AsyncState>
      </section>
    </>
  )
}
