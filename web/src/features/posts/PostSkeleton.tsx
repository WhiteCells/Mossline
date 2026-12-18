import { Skeleton } from '@astryxdesign/core/Skeleton'
import { VStack } from '@astryxdesign/core/VStack'

export function PostSkeleton() {
  return (
    <VStack as="article" gap={0} className="post-card" aria-hidden="true">
      <VStack className="post-date">
        <Skeleton width="5rem" height="1rem" />
      </VStack>
      <VStack gap={2} className="post-content">
        <Skeleton width="70%" height="1.5rem" />
        <Skeleton width="90%" height="1rem" />
        <Skeleton width="40%" height="1rem" />
      </VStack>
    </VStack>
  )
}
