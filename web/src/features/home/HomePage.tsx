import { Link } from 'react-router-dom'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { HStack } from '@astryxdesign/core/HStack'
import { Hero } from './Hero'
import type { SiteAppearance } from './appearance'
import type { Post } from '../posts/types'
import type { ResourceState } from '../../shared/hooks/resource'
import { PostCollection } from '../posts/PostCollection'
import { AsyncState } from '../../shared/ui/AsyncState'

interface HomePageProps {
  resource: ResourceState<Post[]>
  appearance: SiteAppearance
}

export function HomePage({ resource, appearance }: HomePageProps) {
  const { status, error, retry } = resource
  const posts = resource.data ?? []
  return (
    <>
      <Hero appearance={appearance} />
      <section
        className="home-journal section-shell"
        aria-labelledby="home-stories-title"
      >
        <HStack
          justify="between"
          align="center"
          gap={3}
          className="journal-section-heading"
        >
          <Heading level={2} id="home-stories-title">
            最近文章
          </Heading>
          <Link to="/articles" className="journal-link">
            全部文章{' '}
            <Text
              as="span"
              type="supporting"
              aria-hidden="true"
              color="inherit"
            >
              →
            </Text>
          </Link>
        </HStack>
        <AsyncState status={status} error={error} onRetry={retry}>
          <PostCollection posts={posts.slice(0, 6)} />
        </AsyncState>
      </section>
    </>
  )
}
