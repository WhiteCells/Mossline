import { useState } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Link } from 'react-router-dom'
import type { Post } from './types'

interface PostCardProps {
  post: Post
  headingLevel?: 2 | 3
}

export function PostCard({ post, headingLevel = 3 }: PostCardProps) {
  const [failedCover, setFailedCover] = useState('')
  const path = `/articles/${encodeURIComponent(post.slug)}`
  const cover =
    /^(\/|https?:\/\/)/i.test(post.cover) && failedCover !== post.cover
  const date = post.published_at?.slice(0, 10)
  return (
    <article className={`post-card${cover ? ' has-cover' : ''}`}>
      <VStack gap={1} className="post-date">
        <time dateTime={date}>
          {date?.replaceAll('-', '.') || '未标注日期'}
        </time>
        {post.is_top && (
          <Text type="supporting" color="accent">
            置顶
          </Text>
        )}
      </VStack>
      <VStack gap={1.5} className="post-content">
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
        <HStack gap={2} align="center" wrap="wrap" className="post-meta">
          <Link
            className="post-tag"
            to={`/categories?name=${encodeURIComponent(post.category)}`}
          >
            {post.category}
          </Link>
          <Text type="supporting" color="secondary">
            {post.reading_time} 分钟阅读
          </Text>
        </HStack>
      </VStack>
      {cover && (
        <img
          className="post-cover-image"
          src={post.cover}
          alt=""
          loading="lazy"
          onError={() => setFailedCover(post.cover)}
        />
      )}
    </article>
  )
}
