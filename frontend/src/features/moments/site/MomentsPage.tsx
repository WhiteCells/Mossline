import { ContentPage } from '../../../shared/ui/ContentPage'
import { useApiResource } from '../../../shared/hooks/useApiResource'
import { parseMoments } from './parseMoments'
import { VStack } from '@astryxdesign/core/VStack'
import { MomentEntry } from './MomentEntry'

const LIST_QUERY = { page: 1, size: 50 }

export function MomentsPage() {
  const resource = useApiResource('/api/moment', parseMoments, LIST_QUERY)
  const moments = resource.data ?? []

  return (
    <ContentPage title="动态" resource={resource} empty={!moments.length}>
      <VStack gap={0} className="collection-list">
        {moments.map((moment) => (
          <MomentEntry key={moment.id} moment={moment} />
        ))}
      </VStack>
    </ContentPage>
  )
}
