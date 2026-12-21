import type { Post } from './types'
import type { ReactNode } from 'react'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { VStack } from '@astryxdesign/core/VStack'
import { PostCard } from './PostCard'
import { Icon } from '../../../shared/ui/Icon'

interface PostCollectionProps {
  posts: Post[]
  headingLevel?: 2 | 3
  emptyTitle?: string
  emptyDescription?: string
  emptyActions?: ReactNode
}

export function PostCollection({
  posts,
  headingLevel = 2,
  emptyTitle = '暂无文章',
  emptyDescription,
  emptyActions,
}: PostCollectionProps) {
  if (!posts.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        headingLevel={headingLevel}
        actions={emptyActions}
        icon={<Icon name="leaf" size={28} />}
      />
    )
  }

  return (
    <VStack gap={0} className="collection-list" aria-live="polite">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} headingLevel={headingLevel} />
      ))}
    </VStack>
  )
}
