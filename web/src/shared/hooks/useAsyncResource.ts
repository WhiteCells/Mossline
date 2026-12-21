import { useEffect, useMemo, useReducer, useState } from 'react'
import type { AsyncState, ResourceState } from './resource'

/** 重试或切换资源时取消旧请求，卸载后忽略旧结果 */
export function useAsyncResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  enabled = true,
): ResourceState<T> {
  const [revision, retry] = useReducer((value: number) => value + 1, 0)
  const request = useMemo(() => ({ load, revision }), [load, revision])
  const [result, setResult] = useState<{
    request: typeof request
    state: AsyncState<T>
  } | null>(null)

  useEffect(() => {
    if (!enabled || request === result?.request) return
    const controller = new AbortController()
    void request.load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({
            request,
            state: { status: 'success', data, error: null },
          })
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            request,
            state: {
              status: 'error',
              data: null,
              error: error instanceof Error ? error : new Error('请求失败'),
            },
          })
      },
    )
    return () => controller.abort()
  }, [enabled, request, result?.request])

  // 切换资源的首次渲染就丢弃上一次的数据，无需等待 effect 清空。
  if (result?.request !== request)
    return { status: 'loading', data: null, error: null, retry }
  return { ...result.state, retry }
}
