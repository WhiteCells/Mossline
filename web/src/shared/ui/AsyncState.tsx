import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Spinner } from '@astryxdesign/core/Spinner'
import { VStack } from '@astryxdesign/core/VStack'
import type { AsyncState as ResourceStatus } from '../hooks/resource'
import { Icon } from './Icon'

interface AsyncStateProps {
  status: ResourceStatus<unknown>['status']
  error?: Error | null
  empty?: boolean
  emptyTitle?: string
  onRetry?: () => void
  children: ReactNode
}

export function AsyncState({
  status,
  error,
  empty = false,
  emptyTitle = '暂无内容',
  onRetry,
  children,
}: AsyncStateProps) {
  if (status === 'loading')
    return (
      <Center padding={8} role="status" aria-live="polite">
        <Spinner size="lg" label="正在读取内容…" />
      </Center>
    )
  if (status === 'error')
    return (
      <VStack role="alert">
        <EmptyState
          title="无法加载内容"
          description={error?.message || '请稍后重试。'}
          icon={<Icon name="info" size={28} />}
          actions={
            onRetry ? (
              <Button
                label="重新加载"
                variant="secondary"
                icon={<Icon name="arrow" size={17} />}
                onClick={onRetry}
              />
            ) : undefined
          }
        />
      </VStack>
    )
  if (empty)
    return <EmptyState title={emptyTitle} icon={<Icon name="leaf" size={28} />} />
  return children
}
