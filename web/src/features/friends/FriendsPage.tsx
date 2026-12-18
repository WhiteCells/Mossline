import { AsyncState } from '../../shared/ui/AsyncState'
import { PageHero } from '../../shared/ui/PageHero'
import { useApiResource } from '../../shared/hooks/useApiResource'
import { parseFriends } from './parseFriends'
import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/VStack'
import { FriendCard } from './FriendCard'

const LIST_QUERY = { page: 1, size: 100 }

export function FriendsPage() {
  const resource = useApiResource('/api/friend', parseFriends, LIST_QUERY)
  const friends = resource.data ?? []

  return (
    <>
      <PageHero title="友情链接" />
      <section className="inner-page section-shell friends-directory">
        <VStack gap={8}>
          <AsyncState
            status={resource.status}
            error={resource.error}
            empty={!friends.length}
            onRetry={resource.retry}
          >
            <Grid
              columns={{ minWidth: 280, max: 3 }}
              gap={3}
              className="friends-grid"
            >
              {friends.map((friend) => (
                <FriendCard key={friend.id} friend={friend} />
              ))}
            </Grid>
          </AsyncState>
        </VStack>
      </section>
    </>
  )
}
