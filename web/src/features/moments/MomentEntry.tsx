import type { Moment } from './types'
import { Grid } from '@astryxdesign/core/Grid'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { MarkdownContent } from '../../shared/ui/MarkdownContent'

export function MomentEntry({ moment }: { moment: Moment }) {
  const date = moment.published_at || moment.created_at
  const images = (moment.attachments || []).filter((item) =>
    item.mime_type?.startsWith('image/'),
  )

  return (
    <article className="timeline-entry">
      <time dateTime={date} className="timeline-date">
        {date.slice(0, 10).replaceAll('-', '.')}
      </time>
      <VStack gap={3} className="timeline-copy">
        {moment.visibility !== 'public' && (
          <Text type="supporting" color="secondary">
            {moment.visibility === 'private' ? '仅自己可见' : '不公开列出'}
          </Text>
        )}
        <MarkdownContent>{moment.content}</MarkdownContent>
        {images.length > 0 && (
          <Grid
            columns={{ minWidth: 160, max: 3 }}
            gap={2}
            className="moment-images"
          >
            {images.map((image) => (
              <img
                src={image.url}
                alt={image.name || ''}
                key={image.id}
                loading="lazy"
              />
            ))}
          </Grid>
        )}
      </VStack>
    </article>
  )
}
