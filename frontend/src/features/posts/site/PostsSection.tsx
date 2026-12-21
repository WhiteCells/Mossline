import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { VStack } from '@astryxdesign/core/VStack'
import { Icon } from '../../../shared/ui/Icon'
import { PostCollection } from './PostCollection'
import type { Post } from './types'

const PAGE_SIZE = 10

interface PostsSectionProps {
  posts: Post[]
  searchQuery: string
  onClearSearch: () => void
}

export function PostsSection({
  posts,
  searchQuery,
  onClearSearch,
}: PostsSectionProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  return (
    <VStack gap={5}>
      {searchQuery && (
        <HStack gap={3} align="center" justify="between" wrap="wrap">
          <Heading level={2} className="search-results-title">
            “{searchQuery}” 的搜索结果
          </Heading>
          <Button
            label="清除搜索"
            icon={<Icon name="close" size={16} />}
            size="sm"
            onClick={onClearSearch}
          />
        </HStack>
      )}

      <PostCollection
        posts={posts.slice(0, visibleCount)}
        headingLevel={searchQuery ? 3 : 2}
        emptyTitle={searchQuery ? '没有匹配的文章' : '暂无文章'}
        emptyDescription={
          searchQuery
            ? '可以换一个关键词或清除搜索。'
            : '暂时没有已发布的文章。'
        }
        emptyActions={
          searchQuery ? (
            <Button
              label="查看全部文章"
              variant="primary"
              onClick={onClearSearch}
            />
          ) : undefined
        }
      />

      {visibleCount < posts.length && (
        <HStack justify="center">
          <Button
            label="加载更多文章"
            variant="secondary"
            size="md"
            icon={<Icon name="down" size={17} />}
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          />
        </HStack>
      )}
    </VStack>
  )
}
