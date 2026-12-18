import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { AsyncState } from '../../shared/ui/AsyncState'
import { Icon } from '../../shared/ui/Icon'
import { MarkdownContent } from '../../shared/ui/MarkdownContent'
import type { Post } from './types'
import { useAsyncResource } from '../../shared/hooks/useAsyncResource'
import { getPost } from './posts'

interface ArticleHeaderProps {
  post: Post
}

function ArticleHeader({ post }: ArticleHeaderProps) {
  return (
    <VStack gap={4} className="article-detail-header">
      <Text
        type="supporting"
        weight="semibold"
        color="accent"
        className="article-category"
      >
        {post.category}
      </Text>
      <Heading level={1} className="article-title">
        {post.title}
      </Heading>
      <Text type="large" color="secondary" className="article-desc">
        {post.desc}
      </Text>
      <HStack gap={4} wrap="wrap" align="center" className="article-meta">
        <HStack gap={1} align="center">
          <Icon name="calendar" size={15} />
          <Text type="supporting">
            {post.published_at?.slice(0, 10) || '尚未发布'}
          </Text>
        </HStack>
        <HStack gap={1} align="center">
          <Icon name="clock" size={15} />
          <Text type="supporting">{post.reading_time} 分钟</Text>
        </HStack>
        <HStack gap={1} align="center">
          <Icon name="eye" size={15} />
          <Text type="supporting">{post.view_count || 0}</Text>
        </HStack>
      </HStack>
      <HStack gap={2} wrap="wrap" align="center" className="post-tags">
        {post.tags.map((tag) => (
          <Link
            className="post-tag"
            key={tag}
            to={`/tags?name=${encodeURIComponent(tag)}`}
          >
            #{tag}
          </Link>
        ))}
      </HStack>
    </VStack>
  )
}

export function ArticleDetailPage() {
  const { slug } = useParams()
  const load = useCallback(
    (signal: AbortSignal) => getPost(slug ?? '', signal),
    [slug],
  )
  const { data: post, status, error, retry } = useAsyncResource(load)
  const [failedCover, setFailedCover] = useState('')
  const hasCover =
    post?.cover?.startsWith('/') || post?.cover?.startsWith('http')

  return (
    <section className="article-detail section-shell">
      <AsyncState status={status} error={error} onRetry={retry}>
        {post && (
          <VStack gap={6}>
            <HStack>
              <Button
                label="返回文章"
                href="/articles"
                as={Link}
                variant="ghost"
                size="sm"
                icon={<Icon name="arrowLeft" size={16} />}
                className="article-back"
              />
            </HStack>
            <ArticleHeader post={post} />
            {hasCover && failedCover !== post.cover ? (
              <img
                className="article-cover"
                src={post.cover}
                alt=""
                onError={() => setFailedCover(post.cover)}
              />
            ) : null}
            <MarkdownContent>{post.content}</MarkdownContent>
          </VStack>
        )}
      </AsyncState>
    </section>
  )
}
