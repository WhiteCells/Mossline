import type { Post } from './types'

export type PostGroup = 'category' | 'tag'

/** 保留文章列表原有的分组顺序和组内排序。 */
export function groupPosts(posts: Post[], groupBy: PostGroup) {
  const groups = new Map<string, Post[]>()
  for (const post of posts) {
    const names = groupBy === 'category' ? [post.category] : post.tags
    for (const name of names) {
      const group = groups.get(name)
      if (group) group.push(post)
      else groups.set(name, [post])
    }
  }
  return groups
}

export function filterPosts(posts: Post[], searchQuery: string) {
  const query = searchQuery.trim().toLocaleLowerCase('zh-CN')
  if (!query) return posts
  return posts.filter((post) =>
    [post.title, post.desc, post.category, ...post.tags]
      .join(' ')
      .toLocaleLowerCase('zh-CN')
      .includes(query),
  )
}
