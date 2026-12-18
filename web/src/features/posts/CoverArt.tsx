interface CoverArtProps {
  variant: string
}

export function CoverArt({ variant }: CoverArtProps) {
  const image =
    variant === 'room' || variant === 'letter'
      ? 'study'
      : variant === 'code'
        ? 'house'
        : 'sail'
  return (
    <img className="cover-art" src={`/${image}.webp`} alt="" loading="lazy" />
  )
}
