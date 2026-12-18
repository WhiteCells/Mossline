import type { Post } from './types'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { PostCard } from './PostCard'

interface PostCollectionProps {
  posts: Post[]
  emptyTitle?: string
  emptyDescription?: string
}

export function PostCollection({
  posts,
  emptyTitle = '暂无文章',
  emptyDescription,
}: PostCollectionProps) {
  if (!posts.length) {
    return (
      <VStack gap={1} className="journal-empty">
        <Text weight="semibold">{emptyTitle}</Text>
        {emptyDescription && <Text color="secondary">{emptyDescription}</Text>}
      </VStack>
    )
  }

  return (
    <VStack className="posts-list">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </VStack>
  )
}
