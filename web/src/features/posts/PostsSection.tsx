import type { Post } from './types'
import type { ResourceState } from '../../shared/hooks/resource'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { VStack } from '@astryxdesign/core/VStack'
import { Icon } from '../../shared/ui/Icon'
import { PostCard } from './PostCard'
import { PostSkeleton } from './PostSkeleton'

const PAGE_SIZE = 10

interface PostsSectionProps {
  resource: ResourceState<Post[]>
  searchQuery: string
  onClearSearch: () => void
}

export function PostsSection({
  resource,
  searchQuery,
  onClearSearch,
}: PostsSectionProps) {
  const { status, error, retry } = resource
  const posts = useMemo(() => resource.data ?? [], [resource.data])
  const [activeCategory, setActiveCategory] = useState('全部')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const categoryNames = useMemo(
    () => ['全部', ...new Set(posts.map((post) => post.category))],
    [posts],
  )
  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('zh-CN')
    return posts.filter((post) => {
      const matchesCategory =
        activeCategory === '全部' || post.category === activeCategory
      const searchSource = [post.title, post.desc, post.category, ...post.tags]
        .join(' ')
        .toLocaleLowerCase('zh-CN')
      return matchesCategory && (!query || searchSource.includes(query))
    })
  }, [activeCategory, posts, searchQuery])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [activeCategory, searchQuery])

  useEffect(() => {
    setActiveCategory('全部')
  }, [searchQuery])

  return (
    <section className="articles-section section-shell">
      {searchQuery && (
        <HStack
          gap={3}
          align="center"
          justify="between"
          wrap="wrap"
          className="section-heading"
        >
          <Heading level={2}>“{searchQuery}” 的搜索结果</Heading>
          <Button
            label="清除搜索"
            icon={<Icon name="close" size={16} />}
            size="sm"
            onClick={onClearSearch}
          />
        </HStack>
      )}

      {status === 'success' && posts.length > 0 && (
        <HStack className="category-filter">
          <TabList
            value={activeCategory}
            onChange={setActiveCategory}
            size="sm"
          >
            {categoryNames.map((category) => (
              <Tab key={category} value={category} label={category} />
            ))}
          </TabList>
        </HStack>
      )}

      <VStack aria-live="polite" className="posts-list">
        {status === 'loading' && (
          <>
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </>
        )}

        {status === 'error' && (
          <EmptyState
            title="无法加载文章"
            description={error?.message || '请稍后再试'}
            icon={<Icon name="info" size={28} />}
            actions={
              <Button
                label="重新加载"
                variant="primary"
                icon={<Icon name="arrow" size={17} />}
                onClick={retry}
              />
            }
          />
        )}

        {status === 'success' && filteredPosts.length === 0 && (
          <EmptyState
            title={searchQuery ? '没有匹配的文章' : '暂无文章'}
            description={
              searchQuery
                ? '可以换一个关键词或清除搜索。'
                : '暂时没有已发布的文章。'
            }
            icon={<Icon name="leaf" size={28} />}
            actions={
              posts.length > 0 || searchQuery ? (
                <Button
                  label="查看全部文章"
                  variant="primary"
                  onClick={() => {
                    setActiveCategory('全部')
                    onClearSearch()
                  }}
                />
              ) : undefined
            }
          />
        )}

        {status === 'success' &&
          filteredPosts
            .slice(0, visibleCount)
            .map((post) => (
              <PostCard key={post.id} post={post} headingLevel={2} />
            ))}
      </VStack>

      {status === 'success' && visibleCount < filteredPosts.length && (
        <HStack justify="center" className="load-more-row">
          <Button
            label="加载更多文章"
            variant="secondary"
            size="md"
            icon={<Icon name="down" size={17} />}
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          />
        </HStack>
      )}
    </section>
  )
}
