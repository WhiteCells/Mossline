import { defineTheme } from '@astryxdesign/core/theme'
import { matchaTheme } from '@astryxdesign/theme-matcha/built'
import '../astryx-themes'
import { brand, journalHeading } from '../../../frontend/brand'

export const mosslineTheme = defineTheme({
  ...brand,
  extends: matchaTheme,
  typography: {
    ...brand.typography,
    heading: journalHeading,
  },
})
