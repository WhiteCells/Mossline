import { Link } from 'react-router-dom'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Hero } from './Hero'
import type { SiteAppearance } from '../appearance/appearance'
import type { Post } from '../posts/site/types'
import type { ResourceState } from '../../shared/hooks/resource'
import { PostCollection } from '../posts/site/PostCollection'
import { RECENT_POST_COUNT } from '../posts/site/posts'
import { AsyncState } from '../../shared/ui/AsyncState'
import { Icon } from '../../shared/ui/Icon'

interface HomePageProps {
  resource: ResourceState<Post[]>
  appearance: SiteAppearance
}

export function HomePage({ resource, appearance }: HomePageProps) {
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
            全部文章 <Icon name="arrow" size={16} aria-hidden="true" />
          </Link>
        </HStack>
        <AsyncState resource={resource}>
          <PostCollection
            posts={posts.slice(0, RECENT_POST_COUNT)}
            headingLevel={3}
          />
        </AsyncState>
      </section>
    </>
  )
}
