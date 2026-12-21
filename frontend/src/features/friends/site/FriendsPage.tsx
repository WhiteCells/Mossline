import { ContentPage } from '../../../shared/ui/ContentPage'
import { useApiResource } from '../../../shared/hooks/useApiResource'
import { parseFriends } from './parseFriends'
import { Grid } from '@astryxdesign/core/Grid'
import { FriendCard } from './FriendCard'

const LIST_QUERY = { page: 1, size: 100 }

export function FriendsPage() {
  const resource = useApiResource('/api/friend', parseFriends, LIST_QUERY)
  const friends = resource.data ?? []

  return (
    <ContentPage title="友情链接" resource={resource} empty={!friends.length}>
      <Grid columns={{ minWidth: 280, max: 3 }} gap={3}>
        {friends.map((friend) => (
          <FriendCard key={friend.id} friend={friend} />
        ))}
      </Grid>
    </ContentPage>
  )
}
