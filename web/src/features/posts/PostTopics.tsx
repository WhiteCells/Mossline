import { HStack } from '@astryxdesign/core/HStack'
import { Link } from 'react-router-dom'

interface PostTopicsProps {
  category: string
  tags?: string[]
}

export function PostTopics({ category, tags }: PostTopicsProps) {
  return (
    <HStack gap={2} wrap="wrap" align="center">
      <Link
        className="post-tag"
        to={`/categories?name=${encodeURIComponent(category)}`}
      >
        {category}
      </Link>
      {tags?.map((tag) => (
        <Link
          className="post-tag"
          key={tag}
          to={`/tags?name=${encodeURIComponent(tag)}`}
        >
          #{tag}
        </Link>
      ))}
    </HStack>
  )
}
