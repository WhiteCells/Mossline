import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ResourceState } from '../../../shared/hooks/resource'
import { AsyncState } from '../../../shared/ui/AsyncState'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import type { Post } from './types'
import { filterPosts } from './postFilters'
import { Icon } from '../../../shared/ui/Icon'

interface SearchDialogProps {
  open: boolean
  resource: ResourceState<Post[]>
  initialQuery: string
  onClose: () => void
  onSearch: (query: string) => void
}

export function SearchDialog({ open, ...props }: SearchDialogProps) {
  return open ? <SearchPanel key={props.initialQuery} {...props} /> : null
}

function SearchPanel({
  resource,
  initialQuery,
  onClose,
  onSearch,
}: Omit<SearchDialogProps, 'open'>) {
  const navigate = useNavigate()
  const posts = resource.data ?? []
  const [value, setValue] = useState(initialQuery)

  const query = value.trim()
  const matches = query ? filterPosts(posts, query) : []

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch(query)
    onClose()
  }

  return (
    <Dialog
      isOpen
      aria-label="搜索文章"
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose()
      }}
      width={560}
      maxHeight="84dvh"
      purpose="info"
      padding={3}
    >
      <VStack gap={3} className="search-dialog">
        <form onSubmit={submit} className="search-dialog__form">
          <HStack gap={2} align="end" className="search-row">
            <TextInput
              type="search"
              label="搜索关键词"
              isLabelHidden
              value={value}
              onChange={setValue}
              placeholder="输入关键词…"
              startIcon={<Icon name="search" size={18} />}
              hasClear
              hasAutoFocus
              size="lg"
              width="100%"
            />
            <Button type="submit" label="搜索" variant="primary" size="lg" />
          </HStack>
        </form>
        {query && (
          <AsyncState resource={resource}>
            <VStack gap={2} aria-live="polite">
              <HStack justify="between" align="center">
                <Text type="label" weight="semibold">
                  匹配的文章
                </Text>
                <Text type="supporting" color="secondary">
                  {matches.length} 篇
                </Text>
              </HStack>
              {matches.length ? (
                <List hasDividers density="compact" edge="flush">
                  {matches.slice(0, 4).map((post) => (
                    <ListItem
                      key={post.id}
                      label={post.title}
                      description={post.category}
                      onClick={() => {
                        navigate(`/articles/${encodeURIComponent(post.slug)}`)
                        onClose()
                      }}
                      endContent={<Icon name="arrow" size={16} />}
                    />
                  ))}
                </List>
              ) : (
                <EmptyState
                  title={posts.length ? '没有找到相关文章' : '暂无公开文章'}
                  description={
                    posts.length
                      ? '换一个关键词，或试试分类和标签。'
                      : '文章发布后会出现在这里。'
                  }
                  isCompact
                />
              )}
            </VStack>
          </AsyncState>
        )}
      </VStack>
    </Dialog>
  )
}
