import { matchPath, useLocation } from 'react-router-dom'
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource'
import { getPosts, getRecentPosts } from './posts'

const loadPosts = (signal: AbortSignal) => getPosts({ signal })
const archiveRoutes = ['/articles', '/categories', '/tags']

/** 首页单独取最近文章，已加载完整列表时直接复用。 */
export function usePosts(searchOpen: boolean) {
  const { pathname } = useLocation()
  const needsArchive =
    searchOpen || archiveRoutes.some((path) => matchPath(path, pathname))
  const archive = useAsyncResource(loadPosts, needsArchive)
  const recent = useAsyncResource(
    getRecentPosts,
    pathname === '/' && archive.status !== 'success',
  )
  return { archive, home: archive.status === 'success' ? archive : recent }
}
