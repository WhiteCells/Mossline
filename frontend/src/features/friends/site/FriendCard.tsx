import type { Friend } from './types'
import { Avatar } from '@astryxdesign/core/Avatar'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Icon } from '../../../shared/ui/Icon'

export function FriendCard({ friend }: { friend: Friend }) {
  return (
    <a
      className="friend-card"
      href={friend.uri}
      target="_blank"
      rel="noreferrer"
    >
      <HStack align="center" gap={3}>
        <Avatar
          name={friend.name}
          src={friend.logo}
          size="md"
          tooltip={false}
        />
        <VStack gap={0.5} className="friend-card__copy">
          <Text weight="semibold">{friend.name}</Text>
          {friend.desc && (
            <Text type="supporting" color="secondary" maxLines={2}>
              {friend.desc}
            </Text>
          )}
        </VStack>
        <Icon name="arrow" size={16} />
      </HStack>
    </a>
  )
}
