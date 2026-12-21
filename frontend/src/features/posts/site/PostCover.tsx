import { useState } from 'react'

export function PostCover({
  src,
  thumbnail = false,
}: {
  src: string
  thumbnail?: boolean
}) {
  const [failed, setFailed] = useState('')
  if (!src || src === failed) return null

  return (
    <img
      className={thumbnail ? 'post-cover-image' : 'article-cover'}
      src={src}
      alt=""
      loading={thumbnail ? 'lazy' : 'eager'}
      onError={() => setFailed(src)}
    />
  )
}
