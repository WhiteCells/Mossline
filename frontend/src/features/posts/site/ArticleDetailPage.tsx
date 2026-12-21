import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { AsyncState } from '../../../shared/ui/AsyncState'
import { Icon } from '../../../shared/ui/Icon'
import { MarkdownContent } from '../../../shared/markdown/MarkdownContent'
import type { Post } from './types'
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource'
import { getPost } from './posts'
import { PostCover } from './PostCover'
import { PostTopics } from './PostTopics'

interface ArticleHeaderProps {
  post: Post
}

function ArticleHeader({ post }: ArticleHeaderProps) {
  return (
    <VStack gap={4} className="article-detail-header">
      <Heading level={1} className="article-title">
        {post.title}
      </Heading>
      {post.desc && (
        <Text type="large" color="secondary" className="article-desc">
          {post.desc}
        </Text>
      )}
      {post.published_at && (
        <HStack gap={1} align="center">
          <Icon name="calendar" size={15} />
          <Text type="supporting">
            <time dateTime={post.published_at}>
              {post.published_at.slice(0, 10)}
            </time>
          </Text>
        </HStack>
      )}
      <PostTopics category={post.category} tags={post.tags} />
    </VStack>
  )
}

export function ArticleDetailPage() {
  const { slug } = useParams()
  const load = useCallback(
    (signal: AbortSignal) => getPost(slug ?? '', signal),
    [slug],
  )
  const resource = useAsyncResource(load)
  const post = resource.data

  return (
    <section className="article-detail section-shell">
      <AsyncState resource={resource}>
        {post && (
          <VStack gap={6}>
            <HStack>
              <Link to="/articles" className="journal-link article-back">
                <Icon name="arrowLeft" size={16} aria-hidden="true" />
                全部文章
              </Link>
            </HStack>
            <ArticleHeader post={post} />
            <PostCover src={post.cover} />
            <MarkdownContent>{post.content}</MarkdownContent>
          </VStack>
        )}
      </AsyncState>
    </section>
  )
}
