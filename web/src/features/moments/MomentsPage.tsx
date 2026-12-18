import { AsyncState } from '../../shared/ui/AsyncState'
import { PageHero } from '../../shared/ui/PageHero'
import { useApiResource } from '../../shared/hooks/useApiResource'
import { parseMoments } from './parseMoments'
import { VStack } from '@astryxdesign/core/VStack'
import { MomentEntry } from './MomentEntry'

const LIST_QUERY = { page: 1, size: 50 }

export function MomentsPage() {
  const resource = useApiResource('/api/moment', parseMoments, LIST_QUERY)
  const moments = resource.data ?? []

  return (
    <>
      <PageHero title="动态" />
      <section className="inner-page section-shell moments-timeline">
        <AsyncState
          status={resource.status}
          error={resource.error}
          empty={!moments.length}
          onRetry={resource.retry}
        >
          <VStack gap={0}>
            {moments.map((moment) => (
              <MomentEntry key={moment.id} moment={moment} />
            ))}
          </VStack>
        </AsyncState>
      </section>
    </>
  )
}
