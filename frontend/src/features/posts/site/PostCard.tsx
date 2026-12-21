import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Link } from 'react-router-dom'
import { CollectionEntry } from '../../../shared/ui/CollectionEntry'
import { Icon } from '../../../shared/ui/Icon'
import { PostCover } from './PostCover'
import { PostTopics } from './PostTopics'
import type { Post } from './types'

interface PostCardProps {
  post: Post
  headingLevel: 2 | 3
}

export function PostCard({ post, headingLevel }: PostCardProps) {
  const path = `/articles/${encodeURIComponent(post.slug)}`
  return (
    <CollectionEntry
      date={post.published_at}
      marker={
        post.is_top && (
          <Text type="supporting" color="accent">
            <Icon name="pin" label="置顶" size={16} />
          </Text>
        )
      }
    >
      <VStack gap={1.5}>
        <Heading level={headingLevel} className="post-title">
          <Link to={path}>{post.title}</Link>
        </Heading>
        {post.desc && (
          <Text
            type="body"
            color="secondary"
            maxLines={2}
            className="post-desc"
          >
            {post.desc}
          </Text>
        )}
        <PostTopics category={post.category} />
      </VStack>
      <PostCover src={post.cover} thumbnail />
    </CollectionEntry>
  )
}
