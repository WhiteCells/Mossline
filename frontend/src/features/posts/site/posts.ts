import { apiGet } from '../../../shared/api/site/client.ts'
import { normalizeList } from '../../../shared/api/site/pagination.ts'
import { normalizePost } from './normalizePost.ts'
import type { Post } from './types'

const PAGE_SIZE = 200
export const RECENT_POST_COUNT = 6

async function loadPage(page: number, size: number, signal?: AbortSignal) {
  return normalizeList(
    await apiGet('/api/post', { query: { page, size }, signal }),
  )
}

export async function getRecentPosts(signal: AbortSignal) {
  const first = await loadPage(1, RECENT_POST_COUNT, signal)
  return first.items.map(normalizePost)
}

/** 顺序读取所有分页，统一转换后交给归档、分类、标签和搜索共用 */
export async function getPosts({
  signal,
}: { signal?: AbortSignal } = {}): Promise<Post[]> {
  const first = await loadPage(1, PAGE_SIZE, signal)
  const items = [...first.items]
  for (let page = 2; page <= first.pagination.total_pages; page += 1) {
    items.push(...(await loadPage(page, PAGE_SIZE, signal)).items)
  }
  return items.map(normalizePost)
}

/** 编码 Slug 路径参数，详情切换与卸载时由调用方取消请求 */
export async function getPost(
  slug: string,
  signal?: AbortSignal,
): Promise<Post> {
  return normalizePost(
    await apiGet(`/api/post/${encodeURIComponent(slug)}`, { signal }),
  )
}
