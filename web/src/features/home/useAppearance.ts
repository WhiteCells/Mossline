import { useEffect, useState } from 'react'
import { apiGet } from '../../shared/api/api'
import { defaultAppearance, parseAppearance } from './appearance'

export function useAppearance() {
  const [appearance, setAppearance] = useState(defaultAppearance)
  useEffect(() => {
    let controller: AbortController | undefined
    const load = () => {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      void apiGet('/api/site/appearance', { signal })
        .then((data) => {
          if (signal.aborted) return
          const next = parseAppearance(data)
          if (next) setAppearance(next)
        })
        .catch(() => {
          /* 外观加载失败时保留默认值或上次成功的配置。 */
        })
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      controller?.abort()
      window.removeEventListener('focus', load)
    }
  }, [])
  return appearance
}
