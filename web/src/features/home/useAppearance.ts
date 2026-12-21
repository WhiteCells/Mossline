import { useEffect, useState } from 'react'
import { apiGet } from '../../shared/api/api'
import {
  defaultAppearance,
  parseAppearance,
  type SiteAppearance,
} from '../../../../frontend/appearance'

export function useAppearance() {
  const [appearance, setAppearance] = useState<SiteAppearance | null>(null)
  useEffect(() => {
    let controller: AbortController | undefined
    const load = () => {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      const request = AbortSignal.any([signal, AbortSignal.timeout(8000)])
      void apiGet('/api/site/appearance', { signal: request })
        .then((data) => {
          if (signal.aborted) return
          const next = parseAppearance(data)
          setAppearance((previous) => next ?? previous ?? defaultAppearance)
        })
        .catch(() => {
          if (!signal.aborted)
            setAppearance((previous) => previous ?? defaultAppearance)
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
